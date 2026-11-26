import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { vi } from "vitest";
import type { Env } from "../../env";

export interface StoredR2Entry {
  key: string;
  body: string;
  size: number;
  uploaded: Date;
}

export interface MockAgentHarness {
  ctx: DurableObjectState;
  env: Env;
  db: DatabaseSync;
  r2Store: Map<string, StoredR2Entry>;
  kvStore: Map<string, unknown>;
  aiRun: ReturnType<typeof vi.fn>;
  whenReady: () => Promise<void>;
  cleanup: () => void;
}

function createMockSqlStorage(db: DatabaseSync) {
  return {
    exec(query: string, ...bindings: unknown[]) {
      const trimmed = query.trim();
      const withoutTrailingSemicolon = trimmed.replace(/;+$/, "");
      const hasMultipleStatements =
        bindings.length === 0 && withoutTrailingSemicolon.includes(";");

      if (hasMultipleStatements) {
        db.exec(query);
        const emptyRows: Record<string, unknown>[] = [];
        return {
          [Symbol.iterator]: () => emptyRows.values(),
          next: () => ({ done: true as const, value: undefined }),
          toArray: () => [],
          one: () => {
            throw new Error("Expected 1 row, got 0");
          },
          raw: () => [],
          columnNames: [],
          rowsRead: 0,
          rowsWritten: 0,
        };
      }

      const stmt = db.prepare(query);
      const columns = stmt.columns();
      const sqlBindings = bindings as SQLInputValue[];
      let rows: Record<string, unknown>[] = [];
      let rowsRead = 0;
      let rowsWritten = 0;

      if (columns.length > 0) {
        rows = stmt.all(...sqlBindings) as Record<string, unknown>[];
        rowsRead = rows.length;
      } else {
        const result = stmt.run(...sqlBindings);
        rowsWritten = Number(result.changes ?? 0);
      }

      let cursorIndex = 0;
      return {
        [Symbol.iterator]: () => rows.values(),
        next: () =>
          cursorIndex < rows.length
            ? { done: false as const, value: rows[cursorIndex++] }
            : { done: true as const, value: undefined },
        toArray: () => [...rows],
        one: () => {
          if (rows.length !== 1) {
            throw new Error(`Expected exactly 1 row, got ${rows.length}`);
          }
          return rows[0];
        },
        raw: () => rows.map((row) => Object.values(row)),
        columnNames: columns.map((column) => column.name),
        rowsRead,
        rowsWritten,
      };
    },
    get databaseSize() {
      return 0;
    },
  };
}

export function createMockAgentEnv(
  aiRunImpl?: (...args: unknown[]) => unknown
): MockAgentHarness {
  const db = new DatabaseSync(":memory:");
  const kvStore = new Map<string, unknown>();
  const asyncStore = new Map<string, unknown>();
  const r2Store = new Map<string, StoredR2Entry>();
  let alarm: number | null = null;

  const sql = createMockSqlStorage(db);

  const storage = {
    sql,
    kv: {
      get: <T = unknown>(key: string) => kvStore.get(key) as T | undefined,
      put: (key: string, value: unknown) => {
        kvStore.set(key, value);
      },
      delete: (key: string) => kvStore.delete(key),
      list: (options?: { prefix?: string }) => {
        const prefix = options?.prefix ?? "";
        const entries: [string, unknown][] = [];
        for (const [key, value] of kvStore.entries()) {
          if (!prefix || key.startsWith(prefix)) {
            entries.push([key, value]);
          }
        }
        return entries;
      },
    },
    get: async <T = unknown>(keyOrKeys: string | string[]) => {
      if (Array.isArray(keyOrKeys)) {
        const result = new Map<string, T>();
        for (const key of keyOrKeys) {
          if (asyncStore.has(key)) {
            result.set(key, asyncStore.get(key) as T);
          }
        }
        return result;
      }
      return asyncStore.get(keyOrKeys) as T | undefined;
    },
    put: async (
      keyOrEntries: string | Record<string, unknown>,
      value?: unknown
    ) => {
      if (typeof keyOrEntries === "string") {
        asyncStore.set(keyOrEntries, value);
      } else {
        for (const [key, entryValue] of Object.entries(keyOrEntries)) {
          asyncStore.set(key, entryValue);
        }
      }
    },
    delete: async (keyOrKeys: string | string[]) => {
      if (Array.isArray(keyOrKeys)) {
        let count = 0;
        for (const key of keyOrKeys) {
          if (asyncStore.delete(key)) count += 1;
        }
        return count;
      }
      return asyncStore.delete(keyOrKeys);
    },
    deleteAll: async () => {
      asyncStore.clear();
    },
    list: async <T = unknown>(options?: { prefix?: string }) => {
      const prefix = options?.prefix ?? "";
      const result = new Map<string, T>();
      for (const [key, value] of asyncStore.entries()) {
        if (!prefix || key.startsWith(prefix)) {
          result.set(key, value as T);
        }
      }
      return result;
    },
    sync: async () => {},
    transactionSync: <T>(closure: () => T) => closure(),
    transaction: async <T>(closure: (txn: unknown) => Promise<T>) =>
      await closure(storage),
    getAlarm: async () => alarm,
    setAlarm: async (scheduledTime: number | Date) => {
      alarm =
        scheduledTime instanceof Date ? scheduledTime.getTime() : scheduledTime;
    },
    deleteAlarm: async () => {
      alarm = null;
    },
  };

  const concurrencyTasks: Promise<unknown>[] = [];

  const ctx = {
    id: {
      toString: () => "test-agent-id",
      equals: (other: DurableObjectId) => other.toString() === "test-agent-id",
      name: "default",
    },
    storage,
    waitUntil: (promise: Promise<unknown>) => {
      void Promise.resolve(promise).catch(() => {});
    },
    blockConcurrencyWhile: <T>(callback: () => Promise<T>) => {
      const task = Promise.resolve().then(callback);
      concurrencyTasks.push(task);
      return task;
    },
    getWebSockets: () => [],
    acceptWebSocket: () => {},
    setWebSocketAutoResponse: () => {},
    getTags: () => [],
  } as unknown as DurableObjectState;

  const aiRun = vi.fn(
    aiRunImpl ??
      (async () => ({
        response: "Mock Workers AI response",
      }))
  );

  const r2 = {
    list: vi.fn(async (options?: R2ListOptions) => {
      const prefix = options?.prefix ?? "";
      const objects = Array.from(r2Store.values())
        .filter((entry) => !prefix || entry.key.startsWith(prefix))
        .map((entry) => ({
          key: entry.key,
          size: entry.size,
          uploaded: entry.uploaded,
          etag: "mock-etag",
          httpEtag: '"mock-etag"',
          version: "1",
          checksums: {},
          writeHttpMetadata: () => {},
        }));

      return {
        objects,
        truncated: false,
        delimitedPrefixes: [],
      };
    }),
    get: vi.fn(async (key: string) => {
      const entry = r2Store.get(key);
      if (!entry) {
        return null;
      }
      const bytes = new TextEncoder().encode(entry.body);
      return {
        key: entry.key,
        size: entry.size,
        uploaded: entry.uploaded,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(bytes);
            controller.close();
          },
        }),
        text: async () => entry.body,
        arrayBuffer: async () => bytes.buffer,
        json: async () => JSON.parse(entry.body),
      };
    }),
    put: vi.fn(async (key: string, value: string | ArrayBuffer | ArrayBufferView) => {
      const body =
        typeof value === "string"
          ? value
          : new TextDecoder().decode(
              value instanceof ArrayBuffer ? new Uint8Array(value) : value
            );
      const entry: StoredR2Entry = {
        key,
        body,
        size: new TextEncoder().encode(body).byteLength,
        uploaded: new Date(),
      };
      r2Store.set(key, entry);
      return entry;
    }),
    delete: vi.fn(async (key: string) => {
      r2Store.delete(key);
    }),
  } as unknown as R2Bucket;

  const dbBinding = {
    prepare: vi.fn(() => ({
      bind: vi.fn().mockReturnThis(),
      all: vi.fn(async () => ({ results: [], success: true, meta: {} })),
      first: vi.fn(async () => null),
      run: vi.fn(async () => ({ results: [], success: true, meta: {} })),
    })),
    batch: vi.fn(async () => []),
    exec: vi.fn(async () => ({ count: 0, duration: 0 })),
    dump: vi.fn(async () => new ArrayBuffer(0)),
  } as unknown as D1Database;

  const env: Env = {
    AI: {
      run: aiRun,
    } as unknown as Ai,
    R2: r2,
    DB: dbBinding,
    CfAiPaulibaby: {} as Env["CfAiPaulibaby"],
  };

  return {
    ctx,
    env,
    db,
    r2Store,
    kvStore,
    aiRun,
    whenReady: async () => {
      await Promise.all(concurrencyTasks);
    },
    cleanup: () => {
      db.close();
    },
  };
}
