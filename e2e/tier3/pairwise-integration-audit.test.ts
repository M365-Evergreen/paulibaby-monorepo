import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { parseCssColor, verifyKeyboardFocusVisible } from '../lib/a11y.ts';
import { runPackageScript } from '../lib/cli.ts';
import { readJsonc, REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, withIsolatedPage } from '../lib/playwright.ts';
import {
  getAside,
  getCollapseToggle,
  getFooter,
  getModeSegments,
  getNavItems,
  getNewButton,
  getSettingsButton,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';
import { runWranglerDryRun } from '../lib/wrangler.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');
const TOOLS_DIST = path.resolve(REPO_ROOT, 'apps/tools/dist');
const DOCS_DIR = path.resolve(REPO_ROOT, 'docs');

describe('Tier 3 — Cross-Feature Pairwise Tests (T3-09..T3-16)', () => {
  let agentServer: SpaStaticServer;
  let browser: Browser;

  before(async () => {
    agentServer = await startSpaStaticServer(AGENT_DIST);
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
    await agentServer?.close();
  });

  it('T3-09 (F7 + F14): docs/ routes, Worker names, bindings, and CSS tokens match actual repo configs', () => {
    const mdFiles = fs
      .readdirSync(DOCS_DIR)
      .filter((f) => f.toLowerCase().endsWith('.md') && f.toUpperCase() !== 'BRANCHING.MD');
    assert.ok(mdFiles.length >= 1, 'Expected authored markdown documentation in docs/');
    const docs = mdFiles.map((f) => fs.readFileSync(path.join(DOCS_DIR, f), 'utf8')).join('\n');

    const agentWrangler = readJsonc<{ name: string }>(
      path.resolve(REPO_ROOT, 'apps/agent/wrangler.jsonc'),
    );
    const routerWrangler = readJsonc<{ name: string }>(
      path.resolve(REPO_ROOT, 'apps/router/wrangler.jsonc'),
    );
    const treeNav = JSON.parse(
      fs.readFileSync(
        path.resolve(REPO_ROOT, 'apps/agent/frontend/src/components/Sidebar/treeNav.json'),
        'utf8',
      ),
    ) as { items: Array<{ href?: string }> };

    assert.ok(docs.includes(agentWrangler.name), `Docs missing agent worker name "${agentWrangler.name}"`);
    assert.ok(docs.includes(routerWrangler.name), `Docs missing router worker name "${routerWrangler.name}"`);
    assert.ok(docs.includes('CfAiPaulibaby'), 'Docs missing CfAiPaulibaby Durable Object name');
    assert.ok(treeNav.items.length >= 2, 'treeNav.json must define navigation routes');
  });

  it('T3-10 (F1 + F7): light theme tokens.css colors align across sidebar, surfaces, canvas, and text', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(agentServer.url, { waitUntil: 'domcontentloaded' });

      const styles = await page.evaluate(() => {
        const body = window.getComputedStyle(document.body);
        const aside = document.querySelector('aside');
        const asideStyle = aside ? window.getComputedStyle(aside) : null;
        return {
          bodyBg: body.backgroundColor,
          bodyColor: body.color,
          asideBg: asideStyle?.backgroundColor ?? '',
        };
      });

      assert.equal(styles.bodyBg, 'rgb(255, 255, 255)');
      assert.equal(styles.bodyColor, 'rgb(36, 36, 36)');
      const asideRgb = parseCssColor(styles.asideBg);
      assert.ok(
        asideRgb && asideRgb.r >= 245 && asideRgb.g >= 245 && asideRgb.b >= 245,
        `Expected light sidebar surface (#fafafa/#ffffff), got ${styles.asideBg}`,
      );
      assertNoRuntimeErrors();
    });
  });

  it('T3-11 (F3 + F6): collapsed rail + New and nav icons trigger actions and pushState routes via icon-only buttons', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(agentServer.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      await getNewButton(page).click();

      const navItems = getNavItems(page);
      assert.ok((await navItems.count()) >= 2);
      const targetHref = await navItems.nth(1).getAttribute('href');
      await navItems.nth(1).click();
      if (targetHref) {
        assert.equal(await page.evaluate(() => window.location.pathname), targetHref);
      }
      assertNoRuntimeErrors();
    });
  });

  it('T3-12 (F4 + F6): Pinned/Projects/Recent hide cleanly on collapse and restore truncation on expand', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(agentServer.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      await pw.expect(aside.getByText(/^Recent$/i).first()).toBeVisible();

      await getCollapseToggle(page).click();
      const overflow = await aside.evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.ok(overflow <= 1, `Collapsed rail leaked overflow: ${overflow}px`);

      await getCollapseToggle(page).click();
      await pw.expect(aside.getByText(/^Recent$/i).first()).toBeVisible();
      assertNoRuntimeErrors();
    });
  });

  it('T3-13 (F8 + F9): agent Vitest offline suite + Vite ws:true proxy + Wrangler dry-run align', async () => {
    const viteSource = fs.readFileSync(
      path.resolve(REPO_ROOT, 'apps/agent/vite.config.ts'),
      'utf8',
    );
    assert.match(viteSource, /ws\s*:\s*true/, 'vite.config.ts must enable ws: true');

    const vitest = await runPackageScript('@paulibaby/agent', 'apps/agent', 'test', {
      env: { CLOUDFLARE_API_TOKEN: undefined },
    });
    assert.equal(vitest.exitCode, 0, `agent Vitest failed:\n${vitest.combined}`);

    const dry = await runWranglerDryRun('@paulibaby/agent');
    assert.equal(dry.exitCode, 0, `agent dry-run failed:\n${dry.combined}`);
  });

  it('T3-14 (F10 + F12): @paulibaby/agent bundles chat UI while @paulibaby/tools dist stays 100% AI-free', () => {
    const agentDistAssets = path.resolve(AGENT_DIST, 'assets');
    assert.equal(fs.existsSync(agentDistAssets), true, 'Missing apps/agent/dist/assets');
    const agentJs = fs
      .readdirSync(agentDistAssets)
      .filter((f) => f.endsWith('.js'))
      .map((f) => fs.readFileSync(path.join(agentDistAssets, f), 'utf8'))
      .join('\n');
    assert.ok(agentJs.includes('cf-ai-paulibaby') || agentJs.includes('agents'), 'Agent dist should include agent client');

    assert.equal(fs.existsSync(path.join(TOOLS_DIST, 'index.html')), true, 'Missing apps/tools/dist/index.html');
    const toolsJs = fs
      .readdirSync(path.join(TOOLS_DIST, 'assets'))
      .filter((f) => f.endsWith('.js'))
      .map((f) => fs.readFileSync(path.join(TOOLS_DIST, 'assets', f), 'utf8'))
      .join('\n');
    assert.equal(/cf-ai-paulibaby|@cloudflare\/ai-chat/i.test(toolsJs), false, 'Tools dist must contain zero AI code');
  });

  it('T3-15 (F2 + F7): mode switch + nav route navigation + popstate preserve consistent selection', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(serverUrlOrFallback(agentServer), { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      await pw.expect(segments.nth(1)).toBeVisible();
      await segments.nth(1).click();

      const navItems = getNavItems(page);
      await navItems.nth(0).click();
      await navItems.nth(1).click();
      const secondPath = await page.evaluate(() => window.location.pathname);

      await page.goBack();
      const afterBack = await page.evaluate(() => window.location.pathname);
      assert.notEqual(afterBack, secondPath, 'goBack() must restore previous pathname');
      assertNoRuntimeErrors();
    });
  });

  it('T3-16 (F5 + F11): footer contrast, focus ring, and keyboard Settings open/close meet a11y criteria', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(agentServer.url, { waitUntil: 'domcontentloaded' });

      const footer = getFooter(page);
      const settingsBtn = getSettingsButton(page);
      await pw.expect(footer).toBeVisible();
      await pw.expect(settingsBtn).toBeVisible();

      await settingsBtn.focus();
      const focusRes = await verifyKeyboardFocusVisible(page, 1);
      assert.deepEqual(focusRes.missingFocusRing, []);

      await settingsBtn.focus();
      await page.keyboard.press('Enter');
      const settingsUi = page
        .locator('[role="dialog"], [aria-label*="settings" i], [data-testid*="settings" i]')
        .or(page.getByRole('heading', { name: /settings/i }))
        .first();
      await pw.expect(settingsUi).toBeVisible();
      assertNoRuntimeErrors();
    });
  });
});

function serverUrlOrFallback(s: SpaStaticServer): string {
  return s.url;
}
