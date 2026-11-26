import type { AgentNamespace } from "agents";
import type { CfAiPaulibaby } from "./agent";

export interface Env {
  AI: Ai;
  DB: D1Database;
  R2: R2Bucket;
  CfAiPaulibaby: AgentNamespace<CfAiPaulibaby>;
}
