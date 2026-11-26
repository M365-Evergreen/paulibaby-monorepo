import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { readJsonc, REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, withIsolatedPage } from '../lib/playwright.ts';
import { startSpaStaticServer } from '../lib/static-server.ts';
import { runWranglerDryRun } from '../lib/wrangler.ts';

const TOOLS_DIR = path.resolve(REPO_ROOT, 'apps/tools');
const TOOLS_DIST = path.join(TOOLS_DIR, 'dist');
const DOCS_DIR = path.resolve(REPO_ROOT, 'docs');

function getNewDocsMarkdown(): Array<{ name: string; content: string }> {
  if (!fs.existsSync(DOCS_DIR)) return [];
  return fs
    .readdirSync(DOCS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.md'))
    .map((name) => ({
      name,
      content: fs.readFileSync(path.join(DOCS_DIR, name), 'utf8'),
    }));
}

describe('Tier 2 — Boundary & Negative Cases F12–F14', () => {
  let browser: Browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  // --- F12 Boundaries ---
  it('T2-F12-1: empty HTML input keeps output empty and Copy/Download disabled', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        await page.getByRole('button', { name: 'Clear input' }).click();
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();

        await pw.expect(page.getByLabel(/Markdown output/i)).toHaveValue('');
        await pw.expect(page.getByRole('button', { name: 'Copy' })).toBeDisabled();
        await pw.expect(page.getByRole('button', { name: 'Download' })).toBeDisabled();
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  it('T2-F12-2: XSS active-content HTML stays inert and scripts/iframes/handlers are stripped', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        await page
          .getByLabel(/HTML source/i)
          .fill('<img src=x onerror="window.__xss=1"><script>window.__xss=2</script><iframe src="https://evil.test"></iframe><p>Safe</p>');
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();

        const output = await page.getByLabel(/Markdown output/i).inputValue();
        assert.ok(output.includes('Safe'), `Expected "Safe" in output, got:\n${output}`);
        assert.equal(
          /(onerror|<script|<iframe|__xss)/i.test(output),
          false,
          `Active XSS tag/handler leaked into output:\n${output}`,
        );
        const xss = await page.evaluate(() => (window as unknown as { __xss?: number }).__xss);
        assert.equal(xss, undefined, 'XSS payload must never execute');
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  it('T2-F12-3: uploading non-HTML .txt file displays validation error without overwriting output', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();
        const beforeOutput = await page.getByLabel(/Markdown output/i).inputValue();
        assert.ok(beforeOutput.length > 0);

        const fileInput = page.getByLabel(/Local HTML file/i);
        await fileInput.setInputFiles({
          name: 'notes.txt',
          mimeType: 'text/plain',
          buffer: Buffer.from('plain text file', 'utf8'),
        });

        await pw.expect(page.getByText('Select an .html or .htm file.')).toBeVisible();
        await pw.expect(page.getByLabel(/Markdown output/i)).toHaveValue('');
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  it('T2-F12-4: large 5,000-item HTML list converts cleanly within 5s and enables Copy/Download', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        const items = Array.from({ length: 5000 }, (_, i) => `<li>Item ${i}</li>`).join('');
        await page.getByLabel(/HTML source/i).fill(`<ul>${items}</ul>`);

        const start = Date.now();
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();
        await pw.expect(page.getByRole('button', { name: 'Copy' })).toBeEnabled({ timeout: 5000 });
        const elapsed = Date.now() - start;
        assert.ok(elapsed < 5000, `5000-item conversion took ${elapsed}ms (>= 5000ms)`);

        const out = await page.getByLabel(/Markdown output/i).inputValue();
        assert.ok(out.includes('Item 0') && out.includes('Item 4999'), 'Missing start/end items in large output');
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  it('T2-F12-5: clipboard rejection shows user-visible "Copy failed" error without unhandled rejection', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.addInitScript(() => {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
              writeText: async () => {
                throw new Error('Permission denied');
              },
            },
          });
        });
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();
        await page.getByRole('button', { name: 'Copy' }).click();

        await pw.expect(page.getByText(/Permission denied|Copy failed/i)).toBeVisible();
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  // --- F13 Boundaries ---
  it('T2-F13-1: apps/tools package.json and built JS assets contain zero AI SDK or /agents/ references', () => {
    const pkgText = fs.readFileSync(path.join(TOOLS_DIR, 'package.json'), 'utf8');
    assert.equal(
      /(@cloudflare\/ai-chat|@ai-sdk|workers-ai|openai|anthropic|"agents")/i.test(pkgText),
      false,
      'apps/tools/package.json must not depend on AI packages',
    );
    assert.equal(fs.existsSync(path.join(TOOLS_DIST, 'index.html')), true, 'Missing apps/tools/dist/index.html');
    const jsAssets = fs
      .readdirSync(path.join(TOOLS_DIST, 'assets'))
      .filter((f) => f.endsWith('.js'));
    assert.ok(jsAssets.length >= 1, 'Expected JS assets in apps/tools/dist/assets');
    for (const file of jsAssets) {
      const content = fs.readFileSync(path.join(TOOLS_DIST, 'assets', file), 'utf8');
      assert.equal(
        /(@cloudflare\/ai-chat|cf-ai-paulibaby|\/agents\/cf-ai-paulibaby)/i.test(content),
        false,
        `Forbidden AI reference found in apps/tools/dist/assets/${file}`,
      );
    }
  });

  it('T2-F13-2: apps/tools/wrangler.jsonc has zero server worker, AI, DO, D1, or R2 bindings', () => {
    const wranglerPath = path.join(TOOLS_DIR, 'wrangler.jsonc');
    assert.equal(fs.existsSync(wranglerPath), true, 'Missing apps/tools/wrangler.jsonc');
    const cfg = readJsonc<Record<string, unknown>>(wranglerPath);
    for (const forbidden of ['ai', 'durable_objects', 'd1_databases', 'r2_buckets', 'main']) {
      assert.equal(cfg[forbidden], undefined, `Unexpected field "${forbidden}" in apps/tools/wrangler.jsonc`);
    }
  });

  it('T2-F13-3: SPA deep-link /tools-nonexistent serves index.html 200 and boots React app cleanly', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        const res = await page.goto(`${server.url}/tools-nonexistent`, {
          waitUntil: 'domcontentloaded',
        });
        assert.equal(res?.status(), 200);
        await pw.expect(page.getByRole('heading', { name: /HTML to Markdown/i })).toBeVisible();
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  it('T2-F13-4: apps/tools operates 100% offline with zero outbound external network requests', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(
        browser,
        async ({ page, outboundExternalUrls, assertNoRuntimeErrors }) => {
          await page.goto(server.url, { waitUntil: 'domcontentloaded' });
          await page.getByRole('button', { name: 'Convert to Markdown' }).click();
          const out = await page.getByLabel(/Markdown output/i).inputValue();
          assert.ok(out.includes('# Browser utilities'));
          assert.deepEqual(outboundExternalUrls, [], `Unexpected external network calls: ${outboundExternalUrls.join(', ')}`);
          assertNoRuntimeErrors();
        },
        { blockExternalNetwork: true },
      );
    } finally {
      await server.close();
    }
  });

  it('T2-F13-5: tools wrangler dry-run runs offline without CLOUDFLARE_API_TOKEN and performs no live deploy', async () => {
    const res = await runWranglerDryRun('@paulibaby/tools', {
      env: { CLOUDFLARE_API_TOKEN: undefined, CLOUDFLARE_ACCOUNT_ID: undefined },
    });
    assert.equal(res.exitCode, 0, `Offline tools dry-run failed:\n${res.combined}`);
    assert.equal(
      /Published|Deployed https:\/\/.*\.workers\.dev/i.test(res.combined),
      false,
      'Dry-run must never perform a live deployment',
    );
  });

  // --- F14 Boundaries ---
  it('T2-F14-1: new architecture docs do NOT falsely claim apps/agent runs in a Dockerfile/Container', () => {
    const docs = getNewDocsMarkdown().filter((d) => d.name.toUpperCase() !== 'BRANCHING.MD');
    assert.ok(docs.length >= 1, 'Expected authored architecture/build markdown doc(s) in docs/');
    const combined = docs.map((d) => d.content).join('\n');
    assert.match(combined, /CfAiPaulibaby|AIChatAgent|Durable Object/i, 'Docs must describe native Workers + Durable Object runtime');
    assert.equal(
      /apps\/agent\s+(currently\s+)?(runs|uses|is deployed as)\s+(a\s+)?(Cloudflare\s+Container|Dockerfile)/i.test(combined),
      false,
      'Docs contain stale claim that apps/agent currently runs as a Cloudflare Container/Dockerfile',
    );
  });

  it('T2-F14-2: docs accurately distinguish apps/router current stub from planned service-binding router', () => {
    const docs = getNewDocsMarkdown().filter((d) => d.name.toUpperCase() !== 'BRANCHING.MD');
    assert.ok(docs.length >= 1, 'Expected authored build markdown doc(s) in docs/');
    const combined = docs.map((d) => d.content).join('\n');
    assert.match(combined, /apps\/router/i);
    assert.match(combined, /stub|placeholder|Router worker response/i, 'Docs must explicitly note apps/router is currently a stub');
  });

  it('T2-F14-3: docs reference exact monorepo package names, Worker names, and /agents/* route', () => {
    const docs = getNewDocsMarkdown().filter((d) => d.name.toUpperCase() !== 'BRANCHING.MD');
    assert.ok(docs.length >= 1, 'Expected authored build markdown doc(s) in docs/');
    const combined = docs.map((d) => d.content).join('\n');
    for (const token of ['@paulibaby/agent', '@paulibaby/tools', '@paulibaby/ui', 'cf-ai-paulibaby', '/agents/']) {
      assert.ok(combined.includes(token), `Docs missing exact identifier "${token}"`);
    }
  });

  it('T2-F14-4: docs Windows pnpm snippets use cmd /c pnpm and never instruct live deploy for local checks', () => {
    const docs = getNewDocsMarkdown().filter((d) => d.name.toUpperCase() !== 'BRANCHING.MD');
    assert.ok(docs.length >= 1, 'Expected authored build markdown doc(s) in docs/');
    const combined = docs.map((d) => d.content).join('\n');
    assert.match(combined, /cmd\s+\/c\s+pnpm/i, 'Docs must document Windows "cmd /c pnpm ..." invocation');
    assert.equal(
      /local\s+(test|verification).*wrangler\s+(deploy(?!\s+--dry-run)|publish)/i.test(combined),
      false,
      'Docs must not instruct live wrangler deploy/publish for local verification',
    );
  });

  it('T2-F14-5: zero leaked API tokens or secrets across docs/', () => {
    const secretPattern = /(CF_API_TOKEN|CLOUDFLARE_API_TOKEN)\s*=\s*['"]?[A-Za-z0-9_-]{20,}|Bearer\s+[A-Za-z0-9._-]{20,}|cfp_[A-Za-z0-9]{10,}/;
    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walk(full));
        else if (/\.(md|txt|json|jsonc|ts|tsx|js|html)$/i.test(entry.name)) out.push(full);
      }
      return out;
    };
    for (const file of walk(DOCS_DIR)) {
      const content = fs.readFileSync(file, 'utf8');
      const match = secretPattern.exec(content);
      assert.equal(match, null, `Potential secret leaked in ${path.relative(REPO_ROOT, file)}: ${match?.[0]}`);
    }
  });
});
