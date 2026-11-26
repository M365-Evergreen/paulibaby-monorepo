// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GenerateTextOnFinishCallback, ToolSet, UIMessage } from "ai";
import { CfAiPaulibaby } from "../agent";
import { createMockAgentEnv, type MockAgentHarness } from "./mocks/mockAgentEnv";

function createByteStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

async function readSseEvents(response: Response): Promise<Array<Record<string, unknown>>> {
  const rawText = await response.text();
  const events: Array<Record<string, unknown>> = [];

  for (const line of rawText.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) {
      continue;
    }
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") {
      continue;
    }
    events.push(JSON.parse(payload) as Record<string, unknown>);
  }

  return events;
}

const noopFinish: GenerateTextOnFinishCallback<ToolSet> = async () => {};

describe("CfAiPaulibaby", () => {
  const harnesses: MockAgentHarness[] = [];

  async function setupAgent(aiRunImpl?: (...args: unknown[]) => unknown) {
    const harness = createMockAgentEnv(aiRunImpl);
    harnesses.push(harness);
    const agent = new CfAiPaulibaby(harness.ctx, harness.env);
    await harness.whenReady();
    return { agent, harness };
  }

  afterEach(() => {
    while (harnesses.length > 0) {
      harnesses.pop()?.cleanup();
    }
  });

  it("initializes with expected initialState and empty chat history", async () => {
    const { agent } = await setupAgent();

    expect(agent.initialState).toEqual({
      pendingWrites: [],
      approvedMcpServers: [],
    });
    expect(agent.state).toEqual({
      pendingWrites: [],
      approvedMcpServers: [],
    });
    expect(agent.messages).toEqual([]);
  });

  it("streams Workers AI SSE responses including chunks split across reader reads", async () => {
    const { agent, harness } = await setupAgent(async () =>
      createByteStream([
        'data: {"response":"Hello"}\n\ndata: {"res',
        'ponse":" world"}\n\ndata: {"response":""}\n\ndata: [DONE]\n\n',
      ])
    );

    await agent.persistMessages([
      {
        id: "msg-1",
        role: "user",
        parts: [{ type: "text", text: "Say hello" }],
      } as UIMessage,
    ]);

    const response = await agent.onChatMessage(noopFinish, {
      requestId: "req-1",
    });

    expect(response).toBeInstanceOf(Response);
    expect(response?.headers.get("content-type")).toContain("text/event-stream");
    expect(harness.aiRun).toHaveBeenCalledWith(
      "@cf/meta/llama-3.1-8b-instruct",
      {
        messages: [
          {
            role: "system",
            content:
              "You are a concise, helpful assistant grounded in the Cloudflare tenant.",
          },
          { role: "user", content: "Say hello" },
        ],
        stream: true,
      },
      undefined
    );

    const events = await readSseEvents(response!);
    expect(events.map((event) => event.type)).toEqual([
      "start",
      "text-start",
      "text-delta",
      "text-delta",
      "text-end",
      "finish",
    ]);
    const deltas = events
      .filter((event) => event.type === "text-delta")
      .map((event) => event.delta);
    expect(deltas).toEqual(["Hello", " world"]);
  });

  it("supports OpenAI-style delta SSE chunks and preserves an existing system prompt", async () => {
    const { agent, harness } = await setupAgent(async () =>
      createByteStream([
        'data: {"choices":[{"delta":{"content":"Chunk 1"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":" Chunk 2"}}]}\n\n',
        "data: [DONE]\n\n",
      ])
    );

    await agent.persistMessages([
      {
        id: "sys-1",
        role: "system",
        parts: [{ type: "text", text: "Custom system instruction" }],
      } as UIMessage,
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Ping" }],
      } as UIMessage,
    ]);

    const response = await agent.onChatMessage(noopFinish, {
      requestId: "req-2",
    });

    expect(harness.aiRun).toHaveBeenCalledWith(
      "@cf/meta/llama-3.1-8b-instruct",
      {
        messages: [
          { role: "system", content: "Custom system instruction" },
          { role: "user", content: "Ping" },
        ],
        stream: true,
      },
      undefined
    );

    const events = await readSseEvents(response!);
    const deltas = events
      .filter((event) => event.type === "text-delta")
      .map((event) => event.delta);
    expect(deltas).toEqual(["Chunk 1", " Chunk 2"]);
    expect(events.at(-1)).toMatchObject({ type: "finish", finishReason: "stop" });
  });

  it("handles non-streaming object fallback responses from env.AI.run", async () => {
    const { agent } = await setupAgent(async () => ({
      choices: [{ message: { content: "Fallback non-stream answer" } }],
    }));

    agent.messages = [
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Fallback?" }],
      } as UIMessage,
    ];

    const response = await agent.onChatMessage(noopFinish, {
      requestId: "req-3",
    });

    const events = await readSseEvents(response!);
    expect(events.map((event) => event.type)).toEqual([
      "start",
      "text-start",
      "text-delta",
      "text-end",
      "finish",
    ]);
    expect(events[2]).toMatchObject({
      type: "text-delta",
      delta: "Fallback non-stream answer",
    });
  });

  it("emits a safe SSE error chunk when env.AI is missing or throws", async () => {
    const { agent: missingAiAgent, harness } = await setupAgent();
    (harness.env as unknown as { AI?: Ai }).AI = undefined;
    missingAiAgent.messages = [
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Hello?" }],
      } as UIMessage,
    ];

    const missingResponse = await missingAiAgent.onChatMessage(noopFinish, {
      requestId: "req-4",
    });
    const missingEvents = await readSseEvents(missingResponse!);
    expect(missingEvents).toMatchObject([
      { type: "start" },
      {
        type: "error",
        errorText: "Workers AI binding is unavailable in this environment.",
      },
    ]);

    const { agent: throwingAgent } = await setupAgent(async () => {
      throw new Error("Upstream Workers AI failure");
    });
    throwingAgent.messages = [
      {
        id: "user-2",
        role: "user",
        parts: [{ type: "text", text: "Hello?" }],
      } as UIMessage,
    ];

    const errorResponse = await throwingAgent.onChatMessage(noopFinish, {
      requestId: "req-5",
    });
    const errorEvents = await readSseEvents(errorResponse!);
    expect(errorEvents).toMatchObject([
      { type: "start" },
      {
        type: "error",
        errorText: "Upstream Workers AI failure",
      },
    ]);
  });

  it("handles AbortSignal cancellation gracefully and releases/cancels stream reader", async () => {
    const controller = new AbortController();
    let cancelCalled = false;

    const hangingStream = new ReadableStream<Uint8Array>({
      start(streamController) {
        streamController.enqueue(
          new TextEncoder().encode('data: {"response":"Partial"}\n\n')
        );
      },
      cancel() {
        cancelCalled = true;
      },
    });

    const { agent, harness } = await setupAgent(async () => hangingStream);
    agent.messages = [
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Cancel me" }],
      } as UIMessage,
    ];

    const response = await agent.onChatMessage(noopFinish, {
      requestId: "req-6",
      abortSignal: controller.signal,
    });

    expect(harness.aiRun).toHaveBeenCalledWith(
      "@cf/meta/llama-3.1-8b-instruct",
      expect.objectContaining({ stream: true }),
      { signal: controller.signal }
    );

    setTimeout(() => controller.abort(), 15);
    const events = await readSseEvents(response!);

    expect(cancelCalled).toBe(true);
    expect(events.some((event) => event.type === "abort")).toBe(true);
  });

  it("preserves search() callable RPC and updates lastQuery in state", async () => {
    const { agent, harness } = await setupAgent(async () => ({
      response: "Workers run at the edge.",
    }));

    const result = await agent.search("What are Cloudflare Workers?");

    expect(result).toEqual({ response: "Workers run at the edge." });
    expect(harness.aiRun).toHaveBeenCalledWith(
      "@cf/meta/llama-3.1-8b-instruct",
      {
        messages: [
          {
            role: "system",
            content:
              "You are a concise search and research assistant grounded in the Cloudflare tenant.",
          },
          { role: "user", content: "What are Cloudflare Workers?" },
        ],
      }
    );
    expect(agent.state.lastQuery).toBe("What are Cloudflare Workers?");
  });

  it("preserves R2 listFiles, readFile, requestWriteFile, and approveWriteFile RPCs", async () => {
    const { agent, harness } = await setupAgent();

    await harness.env.R2.put("notes/hello.txt", "Hello R2");
    await harness.env.R2.put("other/skip.txt", "Skip");

    const filtered = await agent.listFiles("notes/");
    expect(filtered).toHaveLength(1);
    expect(filtered[0]).toMatchObject({ key: "notes/hello.txt", size: 8 });

    await expect(agent.readFile("notes/hello.txt")).resolves.toBe("Hello R2");
    await expect(agent.readFile("missing.txt")).rejects.toThrow(
      "File not found: missing.txt"
    );

    const pending = await agent.requestWriteFile("notes/new.txt", "New body");
    expect(pending.status).toBe("pending_approval");
    expect(pending.path).toBe("notes/new.txt");
    expect(agent.state.pendingWrites).toHaveLength(1);

    const approval = await agent.approveWriteFile(pending.id);
    expect(approval).toEqual({ ok: true, path: "notes/new.txt" });
    expect(agent.state.pendingWrites).toEqual([]);
    await expect(agent.readFile("notes/new.txt")).resolves.toBe("New body");

    await expect(agent.approveWriteFile("unknown-id")).rejects.toThrow(
      "Pending write not found: unknown-id"
    );
  });

  it("preserves connectApprovedMcpServer() RPC and deduplicates approvedMcpServers", async () => {
    const { agent } = await setupAgent();
    const addMcpSpy = vi
      .spyOn(agent, "addMcpServer")
      .mockResolvedValue({ id: "mcp-1", state: "ready" } as Awaited<
        ReturnType<typeof agent.addMcpServer>
      >);

    const first = await agent.connectApprovedMcpServer(
      "docs-mcp",
      "https://mcp.example.com/sse"
    );
    const second = await agent.connectApprovedMcpServer(
      "docs-mcp",
      "https://mcp.example.com/sse"
    );

    expect(first).toEqual({ id: "mcp-1", state: "ready" });
    expect(second).toEqual({ id: "mcp-1", state: "ready" });
    expect(addMcpSpy).toHaveBeenCalledTimes(2);
    expect(agent.state.approvedMcpServers).toEqual([
      "https://mcp.example.com/sse",
    ]);
  });
});
