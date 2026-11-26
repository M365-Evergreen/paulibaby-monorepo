import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runPackageScript } from '../lib/cli.ts';
import { REPO_ROOT } from '../lib/env.ts';
import {
  createAgentWorkerHarness,
  createMockWorkersAiSseStream,
} from '../lib/worker-boundary.ts';
import { runWranglerDryRun } from '../lib/wrangler.ts';

describe('Tier 1 — Backend & Infra Features F8–F9', () => {
  // --- F8: CfAiPaulibaby Streaming Chat Backend ---
  it('T1-F8-1: GET /agents/cf-ai-paulibaby/default/get-messages returns 200 JSON array with CORS header', async () => {
    const harness = await createAgentWorkerHarness();
    try {
      const res = await harness.fetch('/agents/cf-ai-paulibaby/default/get-messages');
      assert.equal(res.status, 200, `Expected 200 from /get-messages, got ${res.status}`);
      assert.ok(
        res.headers.get('access-control-allow-origin'),
        'Expected CORS access-control-allow-origin header',
      );
      const body = (await res.json()) as unknown[];
      assert.ok(Array.isArray(body), 'Expected /get-messages response to be a JSON array');
    } finally {
      harness.dispose();
    }
  });

  it('T1-F8-2: CfAiPaulibaby.onChatMessage streams AI SDK UIMessage SSE chunks from mocked env.AI', async () => {
    const harness = await createAgentWorkerHarness({
      aiRunImpl: async () => createMockWorkersAiSseStream(['Hello ', 'edge!']),
    });
    try {
      const inst = await harness.createInstance('chat-stream');
      if (typeof inst.onChatMessage !== 'function') {
        assert.fail(
          'CfAiPaulibaby must implement onChatMessage() (AIChatAgent upgrade required)',
        );
      }
      inst.messages = [
        { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Say hello' }] },
      ];
      const response = await inst.onChatMessage(() => {}, { requestId: 'req_1' });
      assert.ok(response instanceof Response, 'onChatMessage must return a Response');
      const contentType = response.headers.get('content-type') ?? '';
      assert.ok(
        contentType.includes('text/event-stream'),
        `Expected text/event-stream content-type, got "${contentType}"`,
      );
      const text = await response.text();
      assert.ok(
        text.includes('text-delta') && text.includes('Hello '),
        `Expected UIMessage SSE chunks in stream output, got: ${text.slice(0, 200)}`,
      );
    } finally {
      harness.dispose();
    }
  });

  it('T1-F8-3: @callable search() queries mocked env.AI and updates state.lastQuery', async () => {
    let seenQuery = '';
    const harness = await createAgentWorkerHarness({
      aiRunImpl: async (_model, input) => {
        const typed = input as { messages?: Array<{ role: string; content: string }> };
        seenQuery = typed.messages?.find((m) => m.role === 'user')?.content ?? '';
        return { response: `result for ${seenQuery}` };
      },
    });
    try {
      const inst = await harness.createInstance('search-test');
      const result = (await inst.search('cloudflare workers')) as { response: string };
      assert.equal(seenQuery, 'cloudflare workers');
      assert.equal(result.response, 'result for cloudflare workers');
      assert.equal(inst.state.lastQuery, 'cloudflare workers');
    } finally {
      harness.dispose();
    }
  });

  it('T1-F8-4: @callable R2 approval workflow (requestWriteFile -> approveWriteFile -> listFiles -> readFile)', async () => {
    const harness = await createAgentWorkerHarness();
    try {
      const inst = await harness.createInstance('r2-flow');
      const pending = await inst.requestWriteFile('notes/a.md', 'hi');
      assert.equal(pending.status, 'pending_approval');
      assert.equal(pending.path, 'notes/a.md');
      assert.equal(inst.state.pendingWrites.length, 1);

      const approved = await inst.approveWriteFile(pending.id);
      assert.equal(approved.ok, true);
      assert.equal(inst.state.pendingWrites.length, 0);

      const files = await inst.listFiles('notes/');
      assert.equal(files.length, 1);
      assert.equal(files[0]?.key, 'notes/a.md');

      const content = await inst.readFile('notes/a.md');
      assert.equal(content, 'hi');
    } finally {
      harness.dispose();
    }
  });

  it('T1-F8-5: GET /unknown-path returns 404 Not found so Worker yields non-agent routes', async () => {
    const harness = await createAgentWorkerHarness();
    try {
      const res = await harness.fetch('/unknown-path');
      assert.equal(res.status, 404);
      assert.equal(await res.text(), 'Not found');
    } finally {
      harness.dispose();
    }
  });

  // --- F9: apps/agent Dev Proxy, Deps & Test Infra ---
  it('T1-F9-1: @paulibaby/agent typecheck exits 0 with zero TypeScript diagnostics', async () => {
    const res = await runPackageScript('@paulibaby/agent', 'apps/agent', 'typecheck');
    assert.equal(res.exitCode, 0, `agent typecheck failed:\n${res.combined}`);
  });

  it('T1-F9-2: @paulibaby/agent build exits 0 and generates dist/index.html and dist/assets/*', async () => {
    const res = await runPackageScript('@paulibaby/agent', 'apps/agent', 'build');
    assert.equal(res.exitCode, 0, `agent build failed:\n${res.combined}`);

    const distDir = path.resolve(REPO_ROOT, 'apps/agent/dist');
    assert.equal(fs.existsSync(path.join(distDir, 'index.html')), true, 'Missing apps/agent/dist/index.html');
    const assets = fs.readdirSync(path.join(distDir, 'assets'));
    assert.ok(assets.some((f) => f.endsWith('.js')), 'Expected compiled JS asset in apps/agent/dist/assets');
    assert.ok(assets.some((f) => f.endsWith('.css')), 'Expected compiled CSS asset in apps/agent/dist/assets');
  });

  it('T1-F9-3: @paulibaby/agent test exits 0 with passing Vitest suite', async () => {
    const res = await runPackageScript('@paulibaby/agent', 'apps/agent', 'test');
    assert.equal(res.exitCode, 0, `agent test failed:\n${res.combined}`);
  });

  it('T1-F9-4: @paulibaby/agent wrangler deploy --dry-run validates Worker, DO, AI, DB, R2 bindings', async () => {
    const res = await runWranglerDryRun('@paulibaby/agent');
    assert.equal(res.exitCode, 0, `wrangler dry-run failed:\n${res.combined}`);
    assert.ok(res.combined.includes('CfAiPaulibaby'), 'Expected CfAiPaulibaby DO binding in dry-run output');
    assert.ok(res.combined.includes('AI'), 'Expected AI binding in dry-run output');
    assert.ok(res.combined.includes('DB'), 'Expected DB binding in dry-run output');
    assert.ok(res.combined.includes('R2'), 'Expected R2 binding in dry-run output');
  });

  it('T1-F9-5: apps/agent/vite.config.ts configures ws: true and changeOrigin: true for /agents proxy', async () => {
    const viteConfigPath = path.resolve(REPO_ROOT, 'apps/agent/vite.config.ts');
    const source = fs.readFileSync(viteConfigPath, 'utf8');
    assert.match(source, /['"]\/agents['"]/, 'vite.config.ts must define /agents proxy');
    assert.match(source, /ws\s*:\s*true/, 'vite.config.ts /agents proxy must enable ws: true');
    assert.match(source, /changeOrigin\s*:\s*true/, 'vite.config.ts /agents proxy must enable changeOrigin: true');
  });
});
