import { callable } from "agents";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  isTextUIPart,
  type GenerateTextOnFinishCallback,
  type ToolSet,
  type UIMessage,
} from "ai";
import type { Env } from "./env";

export interface PendingWrite {
  id: string;
  path: string;
  content: string;
  createdAt: string;
}

export interface AgentState {
  lastQuery?: string;
  pendingWrites: PendingWrite[];
  approvedMcpServers: string[];
}

type ModelPromptMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const DEFAULT_CHAT_MODEL = "@cf/meta/llama-3.1-8b-instruct" as keyof AiModels;
const DEFAULT_SYSTEM_PROMPT =
  "You are a concise, helpful assistant grounded in the Cloudflare tenant.";
const SSE_DONE = Symbol("SSE_DONE");

function toModelMessages(messages: UIMessage[]): ModelPromptMessage[] {
  const promptMessages: ModelPromptMessage[] = [];

  for (const message of messages) {
    const content = message.parts
      .filter(isTextUIPart)
      .map((part) => part.text)
      .join("");

    if (content.trim().length === 0) {
      continue;
    }

    promptMessages.push({
      role: message.role,
      content,
    });
  }

  if (promptMessages[0]?.role !== "system") {
    promptMessages.unshift({
      role: "system",
      content: DEFAULT_SYSTEM_PROMPT,
    });
  }

  return promptMessages;
}

function isReadableStream(value: unknown): value is ReadableStream<Uint8Array | string> {
  return (
    value !== null &&
    typeof value === "object" &&
    "getReader" in value &&
    typeof (value as ReadableStream<unknown>).getReader === "function"
  );
}

function extractDeltaFromSseLine(rawLine: string): string | typeof SSE_DONE | null {
  const line = rawLine.trim();
  if (!line || line.startsWith(":") || !line.startsWith("data:")) {
    return null;
  }

  const payload = line.slice(5).trim();
  if (!payload) {
    return null;
  }

  if (payload === "[DONE]") {
    return SSE_DONE;
  }

  try {
    const parsed = JSON.parse(payload) as {
      response?: unknown;
      delta?: unknown;
      text?: unknown;
      choices?: Array<{
        delta?: { content?: unknown };
        text?: unknown;
      }>;
    };

    if (typeof parsed.response === "string") {
      return parsed.response.length > 0 ? parsed.response : null;
    }

    const openAiDelta = parsed.choices?.[0]?.delta?.content;
    if (typeof openAiDelta === "string") {
      return openAiDelta.length > 0 ? openAiDelta : null;
    }

    const openAiText = parsed.choices?.[0]?.text;
    if (typeof openAiText === "string") {
      return openAiText.length > 0 ? openAiText : null;
    }

    if (typeof parsed.delta === "string") {
      return parsed.delta.length > 0 ? parsed.delta : null;
    }

    if (typeof parsed.text === "string") {
      return parsed.text.length > 0 ? parsed.text : null;
    }

    return null;
  } catch {
    return null;
  }
}

function extractNonStreamingText(result: unknown): string {
  if (typeof result === "string") {
    return result;
  }

  if (result === null || typeof result !== "object") {
    return "";
  }

  const record = result as {
    response?: unknown;
    choices?: Array<{
      message?: { content?: unknown };
      text?: unknown;
    }>;
  };

  if (typeof record.response === "string") {
    return record.response;
  }

  const openAiMessage = record.choices?.[0]?.message?.content;
  if (typeof openAiMessage === "string") {
    return openAiMessage;
  }

  const openAiText = record.choices?.[0]?.text;
  if (typeof openAiText === "string") {
    return openAiText;
  }

  return "";
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof Error && error.name === "AbortError") ||
    (typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      error.name === "AbortError")
  );
}

export class CfAiPaulibaby extends AIChatAgent<Env, AgentState> {
  initialState: AgentState = {
    pendingWrites: [],
    approvedMcpServers: [],
  };

  async onChatMessage(
    _onFinish: GenerateTextOnFinishCallback<ToolSet>,
    options?: OnChatMessageOptions
  ): Promise<Response | undefined> {
    const abortSignal = options?.abortSignal;
    const promptMessages = toModelMessages(this.messages);

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        const textId = crypto.randomUUID();
        let textStarted = false;
        let textEnded = false;

        const ensureTextStarted = () => {
          if (!textStarted) {
            writer.write({ type: "text-start", id: textId });
            textStarted = true;
          }
        };

        const ensureTextEnded = () => {
          if (textStarted && !textEnded) {
            writer.write({ type: "text-end", id: textId });
            textEnded = true;
          }
        };

        writer.write({ type: "start" });

        if (abortSignal?.aborted) {
          writer.write({ type: "abort", reason: "aborted" });
          return;
        }

        if (!this.env?.AI || typeof this.env.AI.run !== "function") {
          writer.write({
            type: "error",
            errorText: "Workers AI binding is unavailable in this environment.",
          });
          return;
        }

        try {
          const aiResult = await this.env.AI.run(
            DEFAULT_CHAT_MODEL,
            {
              messages: promptMessages,
              stream: true,
            },
            abortSignal ? { signal: abortSignal } : undefined
          );

          if (abortSignal?.aborted) {
            writer.write({ type: "abort", reason: "aborted" });
            return;
          }

          if (isReadableStream(aiResult)) {
            const reader = aiResult.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            let doneSignalReceived = false;

            const onAbort = () => {
              void reader.cancel("aborted").catch(() => {});
            };
            abortSignal?.addEventListener("abort", onAbort, { once: true });

            try {
              while (true) {
                if (abortSignal?.aborted) {
                  ensureTextEnded();
                  writer.write({ type: "abort", reason: "aborted" });
                  return;
                }

                const { done, value } = await reader.read();
                if (done) {
                  buffer += decoder.decode();
                  break;
                }

                buffer +=
                  typeof value === "string"
                    ? value
                    : decoder.decode(value, { stream: true });

                const lines = buffer.split("\n");
                buffer = lines.pop() ?? "";

                for (const rawLine of lines) {
                  const extracted = extractDeltaFromSseLine(rawLine);
                  if (extracted === SSE_DONE) {
                    doneSignalReceived = true;
                    break;
                  }
                  if (extracted) {
                    ensureTextStarted();
                    writer.write({ type: "text-delta", id: textId, delta: extracted });
                  }
                }

                if (doneSignalReceived) {
                  break;
                }
              }

              if (!doneSignalReceived && buffer.trim().length > 0) {
                const extracted = extractDeltaFromSseLine(buffer);
                if (extracted && extracted !== SSE_DONE) {
                  ensureTextStarted();
                  writer.write({ type: "text-delta", id: textId, delta: extracted });
                }
              }
            } finally {
              abortSignal?.removeEventListener("abort", onAbort);
              if (abortSignal?.aborted) {
                await reader.cancel("aborted").catch(() => {});
              }
              reader.releaseLock();
            }

            if (abortSignal?.aborted) {
              ensureTextEnded();
              writer.write({ type: "abort", reason: "aborted" });
              return;
            }
          } else {
            const fallbackText = extractNonStreamingText(aiResult);
            if (fallbackText.length > 0) {
              ensureTextStarted();
              writer.write({ type: "text-delta", id: textId, delta: fallbackText });
            }
          }

          ensureTextStarted();
          ensureTextEnded();
          writer.write({ type: "finish", finishReason: "stop" });
        } catch (error) {
          ensureTextEnded();
          if (abortSignal?.aborted || isAbortError(error)) {
            writer.write({ type: "abort", reason: "aborted" });
            return;
          }

          const errorText =
            error instanceof Error && error.message
              ? error.message
              : "Failed to generate AI response.";
          writer.write({ type: "error", errorText });
        }
      },
      onError: (error) =>
        error instanceof Error && error.message
          ? error.message
          : "Failed to generate AI response.",
    });

    return createUIMessageStreamResponse({ stream });
  }

  @callable()
  async search(query: string) {
    const response = await this.env.AI.run(
      DEFAULT_CHAT_MODEL,
      {
        messages: [
          {
            role: "system",
            content:
              "You are a concise search and research assistant grounded in the Cloudflare tenant.",
          },
          { role: "user", content: query },
        ],
      }
    );

    this.setState({
      ...this.state,
      lastQuery: query,
    });

    return response;
  }

  @callable()
  async listFiles(prefix?: string) {
    const listed = await this.env.R2.list(prefix ? { prefix } : undefined);
    return listed.objects.map((obj) => ({
      key: obj.key,
      size: obj.size,
      uploaded: obj.uploaded.toISOString(),
    }));
  }

  @callable()
  async readFile(path: string) {
    const obj = await this.env.R2.get(path);
    if (!obj) {
      throw new Error(`File not found: ${path}`);
    }
    return await obj.text();
  }

  @callable()
  async requestWriteFile(path: string, content: string) {
    const pending: PendingWrite = {
      id: crypto.randomUUID(),
      path,
      content,
      createdAt: new Date().toISOString(),
    };

    this.setState({
      ...this.state,
      pendingWrites: [...this.state.pendingWrites, pending],
    });

    return { status: "pending_approval", id: pending.id, path };
  }

  @callable()
  async approveWriteFile(id: string) {
    const pending = this.state.pendingWrites.find((item) => item.id === id);
    if (!pending) {
      throw new Error(`Pending write not found: ${id}`);
    }

    await this.env.R2.put(pending.path, pending.content);

    this.setState({
      ...this.state,
      pendingWrites: this.state.pendingWrites.filter((item) => item.id !== id),
    });

    return { ok: true, path: pending.path };
  }

  @callable()
  async connectApprovedMcpServer(name: string, url: string) {
    const result = await this.addMcpServer(name, url);
    if (!this.state.approvedMcpServers.includes(url)) {
      this.setState({
        ...this.state,
        approvedMcpServers: [...this.state.approvedMcpServers, url],
      });
    }
    return result;
  }
}
