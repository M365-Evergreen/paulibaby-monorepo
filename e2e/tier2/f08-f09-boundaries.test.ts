import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { isScriptCommandSafe, runPackageScript } from '../lib/cli.ts';
import { readJsonc, REPO_ROOT } from '../lib/env.ts';
import { createAgentWorkerHarness } from '../lib/worker-boundary.ts';

const AGENT_DIR = path.resolve(REPO_ROOT, 'apps/agent');

describe('Tier 2 — Boundary & Negative Cases F8–F9', () => {
  // --- F8 Boundaries ---
  it('T2-F8-1: onChatMessage handles unavailable env.AI gracefully without unhandled crash', async () => {
    const harness = await createAgentWorkerHarness({
      aiRunImpl: async () => {
        throw new Error('AI binding unavailable');
      },
    });
    try {
      const inst = await harness.createInstance('ai-down');
      if (typeof inst.onChatMessage !== 'function') {
        assert.fail('CfAiPaulibaby must implement onChatMessage() (M1 required)');
      }
      inst.messages = [
        { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Ping' }] },
      ];
      const res = await inst.onChatMessage(() => {}, { requestId: 'req_err' });
      assert.ok(res instanceof Response, 'onChatMessage must return a safe Response on AI error');
      const body = await res.text();
      assert.ok(body.length > 0, 'Error stream/response should carry diagnostic feedback');
    } finally {
      harness.dispose();
    }
  });

  it('T2-F8-2: readFile rejects cleanly when R2 object is missing', async () => {
    const harness = await createAgentWorkerHarness();
    try {
      const inst = await harness.createInstance('r2-missing');
      await assert.rejects(
        () => inst.readFile('does-not-exist.txt'),
        /File not found: does-not-exist\.txt/,
      );
    } finally {
      harness.dispose();
    }
  });

  it('T2-F8-3: approveWriteFile rejects invalid ID without writing to R2', async () => {
    const harness = await createAgentWorkerHarness();
    try {
      const inst = await harness.createInstance('r2-bad-id');
      await assert.rejects(
        () => inst.approveWriteFile('bad-id'),
        /Pending write not found: bad-id/,
      );
      assert.equal(harness.r2Store.size, 0, 'R2 store must remain empty when approval fails');
    } finally {
      harness.dispose();
    }
  });

  it('T2-F8-4: connectApprovedMcpServer deduplicates repeated server URLs in state', async () => {
    const harness = await createAgentWorkerHarness();
    try {
      const inst = await harness.createInstance('mcp-dedup');
      await inst.connectApprovedMcpServer('srv', 'https://mcp.example');
      await inst.connectApprovedMcpServer('srv', 'https://mcp.example');
      assert.deepEqual(inst.state.approvedMcpServers, ['https://mcp.example']);
    } finally {
      harness.dispose();
    }
  });

  it('T2-F8-5: OPTIONS /agents/cf-ai-paulibaby/default responds with 2xx CORS headers', async () => {
    const harness = await createAgentWorkerHarness();
    try {
      const res = await harness.fetch('/agents/cf-ai-paulibaby/default', {
        method: 'OPTIONS',
        headers: {
          Origin: 'http://127.0.0.1:5173',
          'Access-Control-Request-Method': 'GET',
        },
      });
      assert.ok(res.status >= 200 && res.status < 300, `Expected 2xx on OPTIONS, got ${res.status}`);
      assert.ok(res.headers.get('access-control-allow-origin'), 'Missing CORS allow-origin header');
    } finally {
      harness.dispose();
    }
  });

  // --- F9 Boundaries ---
  it('T2-F9-1: apps/agent/wrangler.jsonc enforces SPA asset fallback and /agents/* worker-first', () => {
    const cfg = readJsonc<{
      assets?: {
        directory?: string;
        not_found_handling?: string;
        run_worker_first?: string[];
      };
    }>(path.join(AGENT_DIR, 'wrangler.jsonc'));
    assert.equal(cfg.assets?.directory, './dist');
    assert.equal(cfg.assets?.not_found_handling, 'single-page-application');
    assert.ok(
      cfg.assets?.run_worker_first?.includes('/agents/*'),
      'run_worker_first must include /agents/*',
    );
  });

  it('T2-F9-2: D1 migrations_dir referenced in apps/agent/wrangler.jsonc exists on disk', () => {
    const cfg = readJsonc<{
      d1_databases?: Array<{ migrations_dir?: string }>;
    }>(path.join(AGENT_DIR, 'wrangler.jsonc'));
    const migrationsDir = cfg.d1_databases?.[0]?.migrations_dir;
    assert.ok(migrationsDir, 'Expected d1_databases[0].migrations_dir in wrangler.jsonc');
    assert.equal(
      fs.existsSync(path.resolve(AGENT_DIR, migrationsDir)),
      true,
      `Configured D1 migrations_dir "${migrationsDir}" does not exist on disk`,
    );
  });

  it('T2-F9-3: apps/agent/tsconfig.json does NOT enable experimentalDecorators', () => {
    const tsconfig = readJsonc<{
      compilerOptions?: { experimentalDecorators?: boolean };
    }>(path.join(AGENT_DIR, 'tsconfig.json'));
    assert.notEqual(
      tsconfig.compilerOptions?.experimentalDecorators,
      true,
      'experimentalDecorators must not be enabled (breaks TC39 stage-3 @callable)',
    );
  });

  it('T2-F9-4: apps/agent non-deploy scripts never invoke wrangler deploy, wrangler publish, or git push', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(AGENT_DIR, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
    };
    for (const name of ['test', 'build', 'typecheck', 'preview', 'dev']) {
      const cmd = pkg.scripts?.[name];
      if (!cmd) continue;
      const check = isScriptCommandSafe(cmd);
      assert.equal(check.safe, true, `Script "${name}" failed R4 check: ${check.reason}`);
    }
  });

  it('T2-F9-5: @paulibaby/agent Vitest suite runs 100% offline with CLOUDFLARE_API_TOKEN unset', async () => {
    const res = await runPackageScript('@paulibaby/agent', 'apps/agent', 'test', {
      env: {
        CLOUDFLARE_API_TOKEN: undefined,
        CLOUDFLARE_ACCOUNT_ID: undefined,
      },
    });
    assert.equal(res.exitCode, 0, `Offline Vitest failed:\n${res.combined}`);
  });
});
