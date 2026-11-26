import { Agent, callable } from "agents";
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

export class CfAiPaulibaby extends Agent<Env, AgentState> {
  initialState: AgentState = {
    pendingWrites: [],
    approvedMcpServers: [],
  };

  @callable()
  async search(query: string) {
    const response = await this.env.AI.run(
      "@cf/meta/llama-3.1-8b-instruct" as keyof AiModels,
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
