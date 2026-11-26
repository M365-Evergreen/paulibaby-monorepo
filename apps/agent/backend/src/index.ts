import { createMcpHandler } from "agents/mcp";
import type { Env } from "./env";
import { AgentDO } from "./agent-do";

// Attach MCP handler to env
export async function fetch(request: Request, env: Env) {
  // Optionally attach MCP handler if needed
  // env.MCP = mcpHandler; // if needed in future
  // Forward to Durable Object
  const namespace = env.AGENT_DO;
  const id = namespace.idFromName("singleton");
  const stub = namespace.get(id);
  return await stub.fetch(request);
}
