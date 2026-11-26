import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, mkIsolatedTempDir, rmDirSafe } from './env.ts';

export interface MockR2Object {
  key: string;
  value: string;
  uploaded: Date;
}

export interface AgentWorkerHarnessOptions {
  aiRunImpl?: (model: string, input: unknown) => Promise<unknown>;
  initialR2?: Record<string, string>;
}

export interface CfAiPaulibabyInstance {
  state: {
    lastQuery?: string;
    pendingWrites: Array<{ id: string; path: string; content: string; createdAt: string }>;
    approvedMcpServers: string[];
  };
  messages?: unknown[];
  fetch: (request: Request) => Promise<Response>;
  search: (query: string) => Promise<unknown>;
  listFiles: (prefix?: string) => Promise<Array<{ key: string; size: number; uploaded: string }>>;
  readFile: (path: string) => Promise<string>;
  requestWriteFile: (
    path: string,
    content: string,
  ) => Promise<{ status: string; id: string; path: string }>;
  approveWriteFile: (id: string) => Promise<{ ok: boolean; path: string }>;
  connectApprovedMcpServer: (name: string, url: string) => Promise<unknown>;
  onChatMessage?: (onFinish: () => void | Promise<void>, options?: Record<string, unknown>) => Promise<Response>;
}

export interface AgentWorkerHarness {
  fetch: (urlOrRequest: string | Request, init?: RequestInit) => Promise<Response>;
  createInstance: (name?: string) => Promise<CfAiPaulibabyInstance>;
  r2Store: Map<string, MockR2Object>;
  dispose: () => void;
}

function createMockDurableObjectState(name: string) {
  const db = new DatabaseSync(':memory:');
  const kv = new Map<string, unknown>();

  const sqlApi = {
    exec(query: string, ...bindings: unknown[]) {
      const stmt = db.prepare(query);
      const isSelect =
        /^\s*(select|pragma|with)\b/i.test(query) || /\breturning\b/i.test(query);
      let rows: Record<string, unknown>[] = [];
      let rowsRead = 0;
      let rowsWritten = 0;

      const sqlBindings = bindings as Array<null | number | bigint | string | Uint8Array>;
      if (isSelect) {
        rows = stmt.all(...sqlBindings) as Record<string, unknown>[];
        rowsRead = rows.length;
      } else {
        const info = stmt.run(...sqlBindings);
        rowsWritten = Number(info.changes ?? 0);
      }

      return {
        toArray() {
          return rows;
        },
        one() {
          return rows[0];
        },
        raw() {
          return rows.map((r) => Object.values(r));
        },
        columnNames: rows[0] ? Object.keys(rows[0]) : [],
        rowsRead,
        rowsWritten,
        [Symbol.iterator]() {
          return rows[Symbol.iterator]();
        },
      };
    },
  };

  return {
    id: { toString: () => `do-${name}`, name },
    waitUntil(p: Promise<unknown>) {
      Promise.resolve(p).catch(() => {});
    },
    blockConcurrencyWhile<T>(fn: () => Promise<T> | T): Promise<T> {
      return Promise.resolve().then(fn);
    },
    getWebSockets() {
      return [];
    },
    acceptWebSocket() {},
    storage: {
      sql: sqlApi,
      kv: {
        get(k: string) {
          return kv.get(k);
        },
        put(k: string, v: unknown) {
          kv.set(k, v);
        },
        delete(k: string) {
          return kv.delete(k);
        },
        list(opts?: { prefix?: string }) {
          const out = new Map<string, unknown>();
          for (const [k, v] of kv.entries()) {
            if (!opts?.prefix || k.startsWith(opts.prefix)) out.set(k, v);
          }
          return out;
        },
      },
      async get(k: string) {
        return kv.get(k);
      },
      async put(k: string, v: unknown) {
        kv.set(k, v);
      },
      async delete(k: string) {
        return kv.delete(k);
      },
      async list() {
        return kv;
      },
      async getAlarm() {
        return null;
      },
      async setAlarm() {},
      async deleteAlarm() {},
    },
    closeDb() {
      db.close();
    },
  };
}

interface EsbuildPluginBuild {
  onResolve: (
    opts: { filter: RegExp },
    cb: (args: { path: string }) => { path: string; namespace: string },
  ) => void;
  onLoad: (
    opts: { filter: RegExp; namespace: string },
    cb: (args: { path: string }) => { contents: string; loader: string },
  ) => void;
}

interface EsbuildModule {
  build: (options: Record<string, unknown>) => Promise<unknown>;
}

export async function createAgentWorkerHarness(
  options: AgentWorkerHarnessOptions = {},
): Promise<AgentWorkerHarness> {
  const reqVite = createRequire(
    createRequire(path.resolve(REPO_ROOT, 'apps/agent/package.json')).resolve('vite'),
  );
  const esbuild = reqVite('esbuild') as EsbuildModule;
  const tmpDir = mkIsolatedTempDir('paulibaby-worker-');
  const outFile = path.join(tmpDir, 'agent-worker.mjs');

  const shimPlugin = {
    name: 'cf-workers-shim',
    setup(build: EsbuildPluginBuild) {
      build.onResolve({ filter: /^cloudflare:/ }, (args) => ({
        path: args.path,
        namespace: 'cf-shim',
      }));
      build.onLoad({ filter: /.*/, namespace: 'cf-shim' }, (args) => {
        if (args.path === 'cloudflare:workers') {
          return {
            contents: `
              export class RpcTarget {}
              export class DurableObject {
                constructor(ctx, env) { this.ctx = ctx; this.env = env; }
              }
              export class WorkerEntrypoint {
                constructor(ctx, env) { this.ctx = ctx; this.env = env; }
              }
              export class WorkflowEntrypoint {}
              export const exports = {};
              export const env = {};
            `,
            loader: 'js',
          };
        }
        if (args.path === 'cloudflare:email') {
          return {
            contents: `export class EmailMessage {}`,
            loader: 'js',
          };
        }
        return { contents: 'export default {};', loader: 'js' };
      });
    },
  };

  await esbuild.build({
    entryPoints: [path.resolve(REPO_ROOT, 'apps/agent/backend/src/index.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    mainFields: ['workerd', 'worker', 'module', 'main'],
    conditions: ['workerd', 'worker', 'import'],
    tsconfig: path.resolve(REPO_ROOT, 'apps/agent/tsconfig.json'),
    plugins: [shimPlugin],
    outfile: outFile,
  });

  const mod = (await import(pathToFileURL(outFile).href)) as {
    CfAiPaulibaby: new (ctx: unknown, env: unknown) => CfAiPaulibabyInstance & {
      addMcpServer?: (name: string, url: string) => Promise<unknown>;
    };
    default: { fetch: (req: Request, env: unknown) => Promise<Response> };
  };

  const r2Store = new Map<string, MockR2Object>();
  if (options.initialR2) {
    for (const [key, value] of Object.entries(options.initialR2)) {
      r2Store.set(key, { key, value, uploaded: new Date() });
    }
  }

  const doInstances = new Map<string, CfAiPaulibabyInstance>();
  const ctxCleanup: Array<() => void> = [];

  const env: Record<string, unknown> = {
    AI: {
      run:
        options.aiRunImpl ??
        (async (_model: string, _input: unknown) => ({
          response: 'mocked-workers-ai-response',
        })),
    },
    R2: {
      list: async (opts?: { prefix?: string }) => {
        const objects = [...r2Store.values()]
          .filter((item) => !opts?.prefix || item.key.startsWith(opts.prefix))
          .map((item) => ({
            key: item.key,
            size: Buffer.byteLength(item.value, 'utf8'),
            uploaded: item.uploaded,
          }));
        return { objects };
      },
      get: async (key: string) => {
        const item = r2Store.get(key);
        if (!item) return null;
        return {
          text: async () => item.value,
        };
      },
      put: async (key: string, value: string | ArrayBuffer) => {
        const str =
          typeof value === 'string'
            ? value
            : Buffer.from(value).toString('utf8');
        r2Store.set(key, { key, value: str, uploaded: new Date() });
      },
    },
    DB: {
      prepare: () => ({
        bind: () => ({
          all: async () => ({ results: [] }),
          first: async () => null,
          run: async () => ({ success: true }),
        }),
      }),
    },
  };

  const createInstance = async (name = 'default'): Promise<CfAiPaulibabyInstance> => {
    const existing = doInstances.get(name);
    if (existing) return existing;
    const ctx = createMockDurableObjectState(name);
    ctxCleanup.push(() => ctx.closeDb());
    const inst = new mod.CfAiPaulibaby(ctx, env);
    // Stub addMcpServer to avoid outbound network connection during unit/boundary MCP deduplication checks
    inst.addMcpServer = async (srvName: string, url: string) => ({
      id: `mcp_${srvName}`,
      url,
      state: 'connected',
    });
    await new Promise((r) => setTimeout(r, 25));
    doInstances.set(name, inst);
    return inst;
  };

  env.CfAiPaulibaby = {
    idFromName: (name: string) => ({ toString: () => `do-${name}`, name }),
    get: (id: { name?: string; toString: () => string }) => ({
      fetch: async (req: Request) => {
        const inst = await createInstance(id.name ?? 'default');
        return await inst.fetch(req);
      },
    }),
  };

  return {
    async fetch(urlOrRequest: string | Request, init?: RequestInit): Promise<Response> {
      const req =
        typeof urlOrRequest === 'string'
          ? new Request(
              urlOrRequest.startsWith('http')
                ? urlOrRequest
                : `http://localhost${urlOrRequest.startsWith('/') ? '' : '/'}${urlOrRequest}`,
              init,
            )
          : urlOrRequest;
      return await mod.default.fetch(req, env);
    },
    createInstance,
    r2Store,
    dispose() {
      for (const close of ctxCleanup) {
        try {
          close();
        } catch {
          // ignore
        }
      }
      rmDirSafe(tmpDir);
    },
  };
}

export function createMockWorkersAiSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const token of chunks) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ response: token })}\n\n`),
        );
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });
}

export function hasBuiltDistEntry(relDistDir: string): boolean {
  return fs.existsSync(path.resolve(REPO_ROOT, relDistDir, 'index.html'));
}
