import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { isScriptCommandSafe, runPackageScript } from '../lib/cli.ts';
import { readJsonc, REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, withIsolatedPage } from '../lib/playwright.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';
import { runWranglerDryRun } from '../lib/wrangler.ts';

const TOOLS_DIR = path.resolve(REPO_ROOT, 'apps/tools');
const TOOLS_DIST = path.resolve(TOOLS_DIR, 'dist');
const DOCS_DIR = path.resolve(REPO_ROOT, 'docs');

function readAllMarkdownDocs(): string {
  if (!fs.existsSync(DOCS_DIR)) return '';
  const files = fs
    .readdirSync(DOCS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.md') && f.toUpperCase() !== 'BRANCHING.MD');
  return files
    .map((f) => `--- ${f} ---\n${fs.readFileSync(path.join(DOCS_DIR, f), 'utf8')}`)
    .join('\n');
}

describe('Tier 1 — Tools & Docs Features F12–F14', () => {
  let browser: Browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  // --- F12: apps/tools Build, Typecheck & Source Fixes ---
  it('T1-F12-1: @paulibaby/tools typecheck exits with code 0', async () => {
    const res = await runPackageScript('@paulibaby/tools', 'apps/tools', 'typecheck');
    assert.equal(res.exitCode, 0, `tools typecheck failed:\n${res.combined}`);
  });

  it('T1-F12-2: @paulibaby/tools build safely uses vite build (never wrangler publish) and creates dist/index.html', async () => {
    const res = await runPackageScript('@paulibaby/tools', 'apps/tools', 'build');
    assert.equal(res.exitCode, 0, `tools build failed:\n${res.combined}`);
    assert.equal(
      fs.existsSync(path.join(TOOLS_DIST, 'index.html')),
      true,
      'Expected apps/tools/dist/index.html after build',
    );
    assert.equal(
      fs.existsSync(path.join(TOOLS_DIST, 'assets')),
      true,
      'Expected apps/tools/dist/assets directory after build',
    );
  });

  it('T1-F12-3: served apps/tools/dist renders HTML to Markdown UI with sample HTML and zero errors', async () => {
    const server: SpaStaticServer = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        await pw.expect(page.getByRole('heading', { name: /HTML to Markdown/i })).toBeVisible();
        await pw.expect(page.getByText(/Convert raw HTML/i)).toBeVisible();
        const sourceBox = page.getByLabel(/HTML source/i);
        const outputBox = page.getByLabel(/Markdown output/i);
        await pw.expect(sourceBox).toContainText(/Browser utilities/i);
        await pw.expect(outputBox).toHaveValue('');
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  it('T1-F12-4: clicking Convert to Markdown converts default sample HTML to expected Markdown', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();

        const output = await page.getByLabel(/Markdown output/i).inputValue();
        assert.ok(output.includes('# Browser utilities'), `Expected ATX heading, got:\n${output}`);
        assert.ok(output.includes('Your **input** stays in your browser.'), `Expected bold text, got:\n${output}`);
        assert.ok(output.includes('-   Private') && output.includes('-   Local'), `Expected list items, got:\n${output}`);
        assert.ok(output.includes('```') && output.includes('const local = true;'), `Expected fenced code block, got:\n${output}`);
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  it('T1-F12-5: changing Turndown options (Setext, *, Indented) updates converted Markdown output', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        await page.getByLabel(/Headings/i).selectOption('setext');
        await page.getByLabel(/Bullet marker/i).selectOption('*');
        await page.getByLabel(/Code blocks/i).selectOption('indented');
        await page
          .getByLabel(/HTML source/i)
          .fill('<h2>Title</h2><ul><li>One</li></ul><pre><code>x</code></pre>');
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();

        const output = await page.getByLabel(/Markdown output/i).inputValue();
        assert.match(output, /Title\r?\n-----/, `Expected Setext underline, got:\n${output}`);
        assert.ok(output.includes('*   One'), `Expected * bullet marker, got:\n${output}`);
        assert.ok(output.includes('    x'), `Expected 4-space indented code, got:\n${output}`);
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  // --- F13: apps/tools Cloudflare Deployment Config ---
  it('T1-F13-1: apps/tools/wrangler.jsonc exists with Workers Static Assets SPA config', async () => {
    const wranglerPath = path.join(TOOLS_DIR, 'wrangler.jsonc');
    assert.equal(fs.existsSync(wranglerPath), true, 'Missing apps/tools/wrangler.jsonc');
    const cfg = readJsonc<{
      name?: string;
      compatibility_date?: string;
      assets?: { directory?: string; not_found_handling?: string };
    }>(wranglerPath);
    assert.ok(cfg.name && cfg.name.length > 0, 'Missing worker name in apps/tools/wrangler.jsonc');
    assert.ok(cfg.compatibility_date, 'Missing compatibility_date in apps/tools/wrangler.jsonc');
    assert.equal(cfg.assets?.directory, './dist');
    assert.equal(cfg.assets?.not_found_handling, 'single-page-application');
  });

  it('T1-F13-2: @paulibaby/tools wrangler deploy --dry-run succeeds locally', async () => {
    const res = await runWranglerDryRun('@paulibaby/tools');
    assert.equal(res.exitCode, 0, `tools wrangler dry-run failed:\n${res.combined}`);
  });

  it('T1-F13-3: apps/tools has zero AI packages, bindings, or agent integrations', async () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(TOOLS_DIR, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ];
    const forbiddenDeps = allDeps.filter((d) =>
      /^(ai|@ai-sdk\/|@cloudflare\/ai-chat|agents|workers-ai|openai|anthropic)/i.test(d),
    );
    assert.deepEqual(forbiddenDeps, [], `Forbidden AI deps in apps/tools: ${forbiddenDeps.join(', ')}`);

    const wranglerPath = path.join(TOOLS_DIR, 'wrangler.jsonc');
    assert.equal(fs.existsSync(wranglerPath), true, 'Missing apps/tools/wrangler.jsonc');
    const cfg = readJsonc<Record<string, unknown>>(wranglerPath);
    assert.equal(cfg.ai, undefined, 'apps/tools/wrangler.jsonc must not define ai binding');
    assert.equal(cfg.durable_objects, undefined, 'apps/tools/wrangler.jsonc must not define durable_objects');
  });

  it('T1-F13-4: apps/tools/package.json build & typecheck scripts are safe (no wrangler publish)', async () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(TOOLS_DIR, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
    };
    assert.ok(pkg.scripts?.build, 'Missing build script in apps/tools/package.json');
    assert.equal(isScriptCommandSafe(pkg.scripts.build).safe, true, `Unsafe build script: ${pkg.scripts.build}`);
    assert.equal(pkg.scripts.build, 'vite build', `Expected build="vite build", got "${pkg.scripts.build}"`);
    assert.equal(pkg.scripts.typecheck, 'tsc -p tsconfig.json');
  });

  it('T1-F13-5: served apps/tools/dist resolves CSS tokens (padding, border, light background)', async () => {
    const server = await startSpaStaticServer(TOOLS_DIST);
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        const panel = page.locator('main').first();
        await pw.expect(panel).toBeVisible();
        const style = await panel.evaluate((el) => {
          const s = window.getComputedStyle(el);
          return {
            bg: s.backgroundColor,
            borderColor: s.borderTopColor,
            paddingTop: parseFloat(s.paddingTop) || 0,
          };
        });
        assert.ok(style.paddingTop > 0, `Expected non-zero padding on tool panel, got ${style.paddingTop}`);
        assert.equal(style.bg, 'rgb(255, 255, 255)', `Expected white panel bg, got ${style.bg}`);
        assert.equal(style.borderColor, 'rgb(230, 230, 230)', `Expected #e6e6e6 border, got ${style.borderColor}`);
        assertNoRuntimeErrors();
      });
    } finally {
      await server.close();
    }
  });

  // --- F14: docs/ Build Documentation ---
  it('T1-F14-1: docs/*.md covers Topic 1 (Overall Monorepo & Application Architecture)', () => {
    const docs = readAllMarkdownDocs();
    const nonBranchingFiles = fs
      .readdirSync(DOCS_DIR)
      .filter((f) => f.toLowerCase().endsWith('.md') && f.toUpperCase() !== 'BRANCHING.MD');
    assert.ok(nonBranchingFiles.length >= 1, 'Expected new build documentation markdown file(s) beyond BRANCHING.md in docs/');
    for (const appRef of ['apps/agent', 'apps/tools', 'apps/router', 'packages/ui']) {
      assert.ok(docs.includes(appRef), `Architecture docs missing reference to ${appRef}`);
    }
  });

  it('T1-F14-2: docs/*.md covers Topic 2 (Inter-App Data & Request Flow)', () => {
    const docs = readAllMarkdownDocs();
    assert.match(docs, /\/agents\//, 'Docs must document /agents/* request flow');
    assert.match(docs, /data\s+flow|request\s+flow|inter-app/i, 'Docs must document inter-app data/request flow');
    assert.match(docs, /cf-ai-paulibaby/i, 'Docs must reference cf-ai-paulibaby worker');
  });

  it('T1-F14-3: docs/*.md covers Topic 3 (apps/router Routing)', () => {
    const docs = readAllMarkdownDocs();
    assert.match(docs, /apps\/router/i, 'Docs must cover apps/router');
    assert.match(docs, /stub|placeholder|Router worker response|service.?binding/i, 'Docs must describe apps/router current stub & routing design');
  });

  it('T1-F14-4: docs/*.md covers Topic 4 (Remaining Tasks)', () => {
    const docs = readAllMarkdownDocs();
    assert.match(docs, /remaining\s+tasks|open\s+tasks|todo|gaps/i, 'Docs must include Remaining Tasks section');
  });

  it('T1-F14-5: docs/*.md covers Topic 5 (Development & Enhancement Roadmap)', () => {
    const docs = readAllMarkdownDocs();
    assert.match(docs, /roadmap|enhancement|next\s+steps|phase/i, 'Docs must include Development & Enhancement Roadmap section');
  });
});
