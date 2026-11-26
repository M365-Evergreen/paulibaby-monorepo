import type { Page, Route, WebSocketRoute } from '@playwright/test';

export interface MockUIMessagePart {
  type: 'text';
  text: string;
}

export interface MockUIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  parts: MockUIMessagePart[];
}

export interface MockHttpError {
  status: 401 | 403 | 503;
  message?: string;
}

export interface AgentMockOptions {
  conversations?: Record<string, MockUIMessage[]>;
  httpError?: MockHttpError | null;
  chunkDelayMs?: number;
  replyChunks?: (userText: string, requestCount: number) => string[];
}

export interface AgentHttpRequestRecord {
  url: string;
  method: string;
  status: number;
}

export interface AgentWsFrameRecord {
  direction: 'client->server' | 'server->client';
  agentName: string;
  payload: Record<string, unknown>;
}

export interface AgentMockController {
  getHttpRequests: () => AgentHttpRequestRecord[];
  getWsFrames: () => AgentWsFrameRecord[];
  getConversations: () => Record<string, MockUIMessage[]>;
  setHttpError: (err: MockHttpError | null) => void;
  setChunkDelayMs: (ms: number) => void;
  setConversationMessages: (agentName: string, messages: MockUIMessage[]) => void;
}

function extractAgentName(urlString: string): string {
  const match = /\/agents\/[^/]+\/([^/?#]+)/.exec(urlString);
  return match ? decodeURIComponent(match[1]) : 'default';
}

function extractUserText(initBodyRaw: unknown): string {
  if (typeof initBodyRaw !== 'string') return '';
  try {
    const parsed = JSON.parse(initBodyRaw) as {
      messages?: Array<{
        role?: string;
        content?: string;
        parts?: Array<{ type?: string; text?: string }>;
      }>;
    };
    const messages = parsed.messages ?? [];
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const m = messages[i];
      if (m?.role === 'user') {
        if (Array.isArray(m.parts)) {
          const textPart = m.parts.find((p) => p.type === 'text' && typeof p.text === 'string');
          if (textPart?.text) return textPart.text;
        }
        if (typeof m.content === 'string') return m.content;
      }
    }
  } catch {
    // Ignore parse errors
  }
  return '';
}

export async function installAgentMock(
  page: Page,
  options: AgentMockOptions = {},
): Promise<AgentMockController> {
  const conversations: Record<string, MockUIMessage[]> = {
    default: [],
    ...(options.conversations ?? {}),
  };
  let httpError: MockHttpError | null = options.httpError ?? null;
  let chunkDelayMs = options.chunkDelayMs ?? 15;
  let requestCounter = 0;

  const httpRequests: AgentHttpRequestRecord[] = [];
  const wsFrames: AgentWsFrameRecord[] = [];

  const defaultReplyChunks = (userText: string): string[] => {
    const summary = userText.trim().slice(0, 80) || 'your request';
    return ['Cloudflare ', 'agent reply: ', `handled "${summary}".`];
  };

  await page.route('**/agents/**', async (route: Route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();

    if (httpError) {
      httpRequests.push({ url, method, status: httpError.status });
      await route.fulfill({
        status: httpError.status,
        headers: {
          'content-type': 'application/json',
          'access-control-allow-origin': '*',
        },
        body: JSON.stringify({
          error: httpError.message ?? `HTTP ${httpError.status} remote storage unavailable`,
        }),
      });
      return;
    }

    if (url.includes('/get-messages')) {
      const agentName = extractAgentName(url);
      const msgs = conversations[agentName] ?? [];
      httpRequests.push({ url, method, status: 200 });
      await route.fulfill({
        status: 200,
        headers: {
          'content-type': 'application/json',
          'access-control-allow-origin': '*',
        },
        body: JSON.stringify(msgs),
      });
      return;
    }

    httpRequests.push({ url, method, status: 200 });
    await route.fulfill({
      status: 200,
      headers: {
        'content-type': 'application/json',
        'access-control-allow-origin': '*',
      },
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.routeWebSocket('**/agents/**', (ws: WebSocketRoute) => {
    const agentName = extractAgentName(ws.url());
    const activeTimers = new Map<string, ReturnType<typeof setTimeout>[]>();
    const cancelledIds = new Set<string>();

    const sendFrame = (payload: Record<string, unknown>) => {
      wsFrames.push({ direction: 'server->client', agentName, payload });
      try {
        ws.send(JSON.stringify(payload));
      } catch {
        // Socket may already be closed
      }
    };

    if (httpError) {
      ws.close({
        code: 1008,
        reason: httpError.message ?? `HTTP ${httpError.status}`,
      });
      return;
    }

    ws.onMessage((raw) => {
      if (typeof raw !== 'string') return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return;
      }

      wsFrames.push({ direction: 'client->server', agentName, payload: msg });

      if (msg.type === 'cf_agent_stream_resume_request') {
        sendFrame({
          type: 'cf_agent_stream_resume_none',
          probeId: msg.probeId ?? null,
          reason: 'idle',
        });
        return;
      }

      if (msg.type === 'cf_agent_chat_clear') {
        conversations[agentName] = [];
        return;
      }

      if (msg.type === 'cf_agent_chat_request_cancel') {
        const reqId = String(msg.id ?? '');
        cancelledIds.add(reqId);
        const timers = activeTimers.get(reqId) ?? [];
        for (const t of timers) clearTimeout(t);
        activeTimers.delete(reqId);
        sendFrame({
          type: 'cf_agent_use_chat_response',
          id: reqId,
          body: '',
          done: true,
        });
        return;
      }

      if (msg.type === 'rpc') {
        sendFrame({
          type: 'rpc',
          id: msg.id ?? 'rpc_1',
          success: true,
          result: { ok: true, method: msg.method },
        });
        return;
      }

      if (msg.type === 'cf_agent_use_chat_request') {
        const reqId = String(msg.id ?? `req_${++requestCounter}`);
        if (httpError) {
          sendFrame({
            type: 'cf_agent_use_chat_response',
            id: reqId,
            body: httpError.message ?? `HTTP ${httpError.status} remote error`,
            error: true,
            done: true,
          });
          return;
        }

        const initObj = (msg.init ?? {}) as { body?: unknown };
        const userText = extractUserText(initObj.body);
        const replyGen = options.replyChunks ?? defaultReplyChunks;
        const chunks = replyGen(userText, ++requestCounter);
        const msgId = `assistant_${requestCounter}`;
        const textId = `txt_${requestCounter}`;

        const history = conversations[agentName] ?? [];
        if (userText) {
          history.push({
            id: `user_${requestCounter}`,
            role: 'user',
            parts: [{ type: 'text', text: userText }],
          });
        }
        conversations[agentName] = history;

        const frames: Array<Record<string, unknown>> = [
          { type: 'start', messageId: msgId },
          { type: 'text-start', id: textId },
          ...chunks.map((delta) => ({ type: 'text-delta', id: textId, delta })),
          { type: 'text-end', id: textId },
          { type: 'finish' },
        ];

        const timers: ReturnType<typeof setTimeout>[] = [];
        activeTimers.set(reqId, timers);

        let fullReply = '';
        frames.forEach((chunk, index) => {
          const timer = setTimeout(() => {
            if (cancelledIds.has(reqId)) return;
            if (chunk.type === 'text-delta' && typeof chunk.delta === 'string') {
              fullReply += chunk.delta;
            }
            sendFrame({
              type: 'cf_agent_use_chat_response',
              id: reqId,
              body: JSON.stringify(chunk),
              done: false,
            });
            if (index === frames.length - 1) {
              activeTimers.delete(reqId);
              history.push({
                id: msgId,
                role: 'assistant',
                parts: [{ type: 'text', text: fullReply }],
              });
              sendFrame({
                type: 'cf_agent_use_chat_response',
                id: reqId,
                body: '',
                done: true,
              });
            }
          }, (index + 1) * chunkDelayMs);
          timers.push(timer);
        });
      }
    });
  });

  return {
    getHttpRequests: () => [...httpRequests],
    getWsFrames: () => [...wsFrames],
    getConversations: () => ({ ...conversations }),
    setHttpError: (err) => {
      httpError = err;
    },
    setChunkDelayMs: (ms) => {
      chunkDelayMs = ms;
    },
    setConversationMessages: (agentName, messages) => {
      conversations[agentName] = messages;
    },
  };
}
