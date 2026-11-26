// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockAgentEnv } from "./mocks/mockAgentEnv";

const { routeAgentRequestMock } = vi.hoisted(() => ({
  routeAgentRequestMock: vi.fn(),
}));

vi.mock("agents", async (importOriginal) => {
  const actual = await importOriginal<typeof import("agents")>();
  return {
    ...actual,
    routeAgentRequest: routeAgentRequestMock,
  };
});

import worker, { CfAiPaulibaby } from "../index";

describe("backend worker entrypoint", () => {
  beforeEach(() => {
    routeAgentRequestMock.mockReset();
  });

  it("re-exports CfAiPaulibaby", () => {
    expect(CfAiPaulibaby).toBeDefined();
  });

  it("delegates /agents/* requests to routeAgentRequest with cors: true", async () => {
    const harness = createMockAgentEnv();
    const expected = new Response("ok", { status: 200 });
    routeAgentRequestMock.mockResolvedValueOnce(expected);

    const request = new Request("https://example.com/agents/cf-ai-paulibaby/default");
    const response = await worker.fetch(request, harness.env);

    expect(routeAgentRequestMock).toHaveBeenCalledWith(request, harness.env, {
      cors: true,
    });
    expect(response).toBe(expected);
    harness.cleanup();
  });

  it("returns 404 Not found when routeAgentRequest returns null", async () => {
    const harness = createMockAgentEnv();
    routeAgentRequestMock.mockResolvedValueOnce(null);

    const request = new Request("https://example.com/unknown-path");
    const response = await worker.fetch(request, harness.env);

    expect(response.status).toBe(404);
    await expect(response.text()).resolves.toBe("Not found");
    harness.cleanup();
  });
});
