import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { isScriptCommandSafe, runPackageScript } from '../lib/cli.ts';
import { readJsonc, REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, withIsolatedPage } from '../lib/playwright.ts';
import { startSpaStaticServer } from '../lib/static-server.ts';
import {
  createAgentWorkerHarness,
  createMockWorkersAiSseStream,
} from '../lib/worker-boundary.ts';
import { createRouterWorkerHarness, runWranglerDryRun } from '../lib/wrangler.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');
const TOOLS_DIST = path.resolve(REPO_ROOT, 'apps/tools/dist');
const DOCS_DIR = path.resolve(REPO_ROOT, 'docs');

describe('Tier 4 — Monorepo Build, Routing & Compliance Scenarios (T4-03, T4-05, T4-06, T4-07)', () => {
  let browser: Browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  it('T4-03: apps/tools Full Build-to-Browser Utility Workload (typecheck, build, dry-run, UI, .txt error, XSS, zero network)', async () => {
    const tc = await runPackageScript('@paulibaby/tools', 'apps/tools', 'typecheck');
    assert.equal(tc.exitCode, 0, `tools typecheck failed:\n${tc.combined}`);

    const bld = await runPackageScript('@paulibaby/tools', 'apps/tools', 'build');
    assert.equal(bld.exitCode, 0, `tools build failed:\n${bld.combined}`);

    const dry = await runWranglerDryRun('@paulibaby/tools');
    assert.equal(dry.exitCode, 0, `tools dry-run failed:\n${dry.combined}`);

    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(
        browser,
        async ({ page, outboundExternalUrls, assertNoRuntimeErrors }) => {
          await page.goto(server.url, { waitUntil: 'domcontentloaded' });

          // 1. Convert sample
          await page.getByRole('button', { name: 'Convert to Markdown' }).click();
          const sampleMd = await page.getByLabel(/Markdown output/i).inputValue();
          assert.ok(sampleMd.includes('# Browser utilities'));

          // 2. Clear -> upload .txt (rejected)
          await page.getByRole('button', { name: 'Clear input' }).click();
          const fileInput = page.getByLabel(/Local HTML file/i);
          await fileInput.setInputFiles({
            name: 'invalid.txt',
            mimeType: 'text/plain',
            buffer: Buffer.from('not html'),
          });
          await pw.expect(page.getByText('Select an .html or .htm file.')).toBeVisible();

          // 3. Upload valid .html -> customize options -> convert
          await fileInput.setInputFiles({
            name: 'sample.html',
            mimeType: 'text/html',
            buffer: Buffer.from('<h2>Doc</h2><ul><li>Item</li></ul><pre><code>code()</code></pre><script>window.__xss=1</script>'),
          });
          await page.getByLabel(/Headings/i).selectOption('setext');
          await page.getByLabel(/Bullet marker/i).selectOption('*');
          await page.getByLabel(/Code blocks/i).selectOption('indented');
          await page.getByRole('button', { name: 'Convert to Markdown' }).click();

          const out = await page.getByLabel(/Markdown output/i).inputValue();
          assert.match(out, /Doc\r?\n---/);
          assert.ok(out.includes('*   Item'));
          assert.ok(out.includes('    code()'));
          assert.equal(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss), undefined);

          // 4. Download trigger & Copy enabled
          await pw.expect(page.getByRole('button', { name: 'Copy' })).toBeEnabled();
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('button', { name: 'Download' }).click(),
          ]);
          assert.equal(download.suggestedFilename(), 'document.md');

          assert.deepEqual(outboundExternalUrls, []);
          assertNoRuntimeErrors();
        },
        { blockExternalNetwork: true },
      );
    } finally {
      await server.close();
    }
  });

  it('T4-05: apps/agent CI Gate Workload (typecheck, Vitest, build, Wrangler dry-run, Worker boundary SSE & R2)', async () => {
    const tc = await runPackageScript('@paulibaby/agent', 'apps/agent', 'typecheck');
    assert.equal(tc.exitCode, 0, `agent typecheck failed:\n${tc.combined}`);

    const tst = await runPackageScript('@paulibaby/agent', 'apps/agent', 'test', {
      env: { CLOUDFLARE_API_TOKEN: undefined },
    });
    assert.equal(tst.exitCode, 0, `agent Vitest failed:\n${tst.combined}`);

    const bld = await runPackageScript('@paulibaby/agent', 'apps/agent', 'build');
    assert.equal(bld.exitCode, 0, `agent build failed:\n${bld.combined}`);

    const dry = await runWranglerDryRun('@paulibaby/agent');
    assert.equal(dry.exitCode, 0, `agent dry-run failed:\n${dry.combined}`);

    const harness = await createAgentWorkerHarness({
      aiRunImpl: async () => createMockWorkersAiSseStream(['CI ', 'gate ', 'ok']),
    });
    try {
      const r404 = await harness.fetch('/non-agent-route');
      assert.equal(r404.status, 404);

      const rMsgs = await harness.fetch('/agents/cf-ai-paulibaby/ci-gate/get-messages');
      assert.equal(rMsgs.status, 200);

      const inst = await harness.createInstance('ci-gate');
      if (typeof inst.onChatMessage !== 'function') {
        assert.fail('onChatMessage must be implemented');
      }
      inst.messages = [{ id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Ping' }] }];
      const sse = await inst.onChatMessage(() => {}, { requestId: 'ci_1' });
      assert.ok((sse.headers.get('content-type') ?? '').includes('text/event-stream'));

      const pending = await inst.requestWriteFile('ci/check.txt', 'passed');
      await inst.approveWriteFile(pending.id);
      assert.equal(await inst.readFile('ci/check.txt'), 'passed');
    } finally {
      harness.dispose();
    }
  });

  it('T4-06: Monorepo Multi-App Routing & Assets Integrity (router dry-run + stub, agent & tools SPA deep-links, docs/)', async () => {
    const routerDry = await runWranglerDryRun('@paulibaby/router');
    assert.equal(routerDry.exitCode, 0, `router dry-run failed:\n${routerDry.combined}`);

    const router = await createRouterWorkerHarness();
    try {
      const res = await router.fetch(new Request('http://localhost/'));
      assert.equal(res.status, 200);
      assert.equal(await res.text(), 'Router worker response');
    } finally {
      router.dispose();
    }

    const agentServer = await startSpaStaticServer(AGENT_DIST);
    const toolsServer = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        const res1 = await page.goto(`${agentServer.url}/deep-link-check`, { waitUntil: 'domcontentloaded' });
        assert.equal(res1?.status(), 200);
        const res2 = await page.goto(`${toolsServer.url}/deep-link-check`, { waitUntil: 'domcontentloaded' });
        assert.equal(res2?.status(), 200);
        await pw.expect(page.getByRole('heading', { name: /HTML to Markdown/i })).toBeVisible();
        assertNoRuntimeErrors();
      });
    } finally {
      await agentServer.close();
      await toolsServer.close();
    }

    const docs = fs
      .readdirSync(DOCS_DIR)
      .filter((f) => f.toLowerCase().endsWith('.md') && f.toUpperCase() !== 'BRANCHING.MD')
      .map((f) => fs.readFileSync(path.join(DOCS_DIR, f), 'utf8'))
      .join('\n');
    assert.match(docs, /apps\/router/i);
    assert.match(docs, /stub|placeholder|Router worker response/i);
  });

  it('T4-07: Whole-Monorepo Compliance, Docs & Security Gate (build/test, 5 doc topics, zero M365, zero AI in tools, R4)', async () => {
    // 1. R4 script safety across workspace packages
    for (const pkgRel of ['apps/agent', 'apps/tools']) {
      const pkg = JSON.parse(fs.readFileSync(path.resolve(REPO_ROOT, pkgRel, 'package.json'), 'utf8')) as {
        scripts?: Record<string, string>;
      };
      for (const scriptName of ['typecheck', 'build', 'test']) {
        const cmd = pkg.scripts?.[scriptName];
        if (!cmd) continue;
        assert.equal(isScriptCommandSafe(cmd).safe, true, `Unsafe ${pkgRel} script "${scriptName}": ${cmd}`);
      }
    }

    // 2. Typecheck & build across agent and tools
    assert.equal((await runPackageScript('@paulibaby/agent', 'apps/agent', 'typecheck')).exitCode, 0);
    assert.equal((await runPackageScript('@paulibaby/agent', 'apps/agent', 'test')).exitCode, 0);
    assert.equal((await runPackageScript('@paulibaby/agent', 'apps/agent', 'build')).exitCode, 0);
    assert.equal((await runPackageScript('@paulibaby/tools', 'apps/tools', 'typecheck')).exitCode, 0);
    assert.equal((await runPackageScript('@paulibaby/tools', 'apps/tools', 'build')).exitCode, 0);

    // 3. Docs 5 required topics + anti-stale Container check
    const mdFiles = fs
      .readdirSync(DOCS_DIR)
      .filter((f) => f.toLowerCase().endsWith('.md') && f.toUpperCase() !== 'BRANCHING.MD');
    assert.ok(mdFiles.length >= 1, 'Expected authored build markdown doc(s) in docs/');
    const docs = mdFiles.map((f) => fs.readFileSync(path.join(DOCS_DIR, f), 'utf8')).join('\n');
    assert.ok(docs.includes('apps/agent') && docs.includes('apps/tools') && docs.includes('apps/router'));
    assert.match(docs, /\/agents\//);
    assert.match(docs, /remaining\s+tasks|open\s+tasks|todo/i);
    assert.match(docs, /roadmap|enhancement/i);
    assert.equal(
      /apps\/agent\s+(currently\s+)?(runs|uses|is deployed as)\s+(a\s+)?(Cloudflare\s+Container|Dockerfile)/i.test(docs),
      false,
    );

    // 4. Zero M365/Copilot copy in agent dist & zero AI in tools
    const agentJs = fs
      .readdirSync(path.join(AGENT_DIST, 'assets'))
      .filter((f) => f.endsWith('.js'))
      .map((f) => fs.readFileSync(path.join(AGENT_DIST, 'assets', f), 'utf8'))
      .join('\n');
    assert.equal(/\b(copilot|m365|microsoft\s*365|spfx|365\s*evergreen)\b/i.test(agentJs), false);

    const toolsWrangler = readJsonc<Record<string, unknown>>(
      path.resolve(REPO_ROOT, 'apps/tools/wrangler.jsonc'),
    );
    assert.equal(toolsWrangler.ai, undefined);
    assert.equal(toolsWrangler.durable_objects, undefined);
  });
});
