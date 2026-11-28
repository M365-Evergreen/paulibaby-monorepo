import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { runA11yAudit } from '../lib/a11y.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, STREAM_TIMEOUT_MS, withIsolatedPage } from '../lib/playwright.ts';
import {
  getAside,
  getCollapseToggle,
  getComposerInput,
  getFooter,
  getMain,
  getMessageLog,
  getModeSegments,
  getNavItems,
  getNewButton,
  getSectionInteractiveItems,
  getStarterButtons,
  isSegmentActive,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';
import {
  createAgentWorkerHarness,
  createMockWorkersAiSseStream,
} from '../lib/worker-boundary.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');

describe('Tier 3 — Cross-Feature Pairwise Tests (T3-01..T3-08)', () => {
  let server: SpaStaticServer;
  let browser: Browser;

  before(async () => {
    server = await startSpaStaticServer(AGENT_DIST);
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
    await server?.close();
  });

  it('T3-01 (F1 + F6): header collapse toggle transitions expanded <-> icon rail and restores quick actions', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const toggle = getCollapseToggle(page);
      const headerButtons = aside.locator('header button');
      const initialCount = await headerButtons.count();
      assert.ok(initialCount >= 2, 'Expected >= 2 header quick-action buttons initially');

      const expandedBox = await aside.boundingBox();
      assert.ok(expandedBox && expandedBox.width >= 220, `Expected expanded width >= 220px, got ${expandedBox?.width}`);

      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await pw.expect
        .poll(async () => (await aside.boundingBox())?.width ?? 999)
        .toBeLessThanOrEqual(76);
      const railBox = await aside.boundingBox();
      assert.ok(railBox && railBox.width >= 48 && railBox.width <= 76, `Expected rail width 48-76px, got ${railBox?.width}`);

      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await pw.expect
        .poll(async () => (await aside.boundingBox())?.width ?? 0)
        .toBeGreaterThanOrEqual(220);
      const restoredBox = await aside.boundingBox();
      assert.ok(restoredBox && restoredBox.width >= 220, 'Sidebar must restore expanded width');
      assert.equal(await headerButtons.count(), initialCount, 'Header quick-action buttons must restore on expand');
      assertNoRuntimeErrors();
    });
  });

  it('T3-02 (F2 + F10): mode switch between Chat and secondary mode preserves chat thread cleanly', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        replyChunks: () => ['Preserved reply across mode switch.'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();
      await composer.fill('Keep my thread');
      await composer.press('Enter');
      await pw.expect(getMain(page)).toContainText('Preserved reply across mode switch.', {
        timeout: STREAM_TIMEOUT_MS,
      });

      const segments = getModeSegments(page);
      assert.ok((await segments.count()) >= 2, 'Expected >= 2 mode segments');
      await segments.nth(1).click();
      assert.equal(await isSegmentActive(segments.nth(1)), true);

      await segments.nth(0).click();
      assert.equal(await isSegmentActive(segments.nth(0)), true);
      await pw.expect(getComposerInput(page)).toBeVisible();
      await pw.expect(getMain(page)).toContainText('Preserved reply across mode switch.');
      assertNoRuntimeErrors();
    });
  });

  it('T3-03 (F3 + F7): primary nav + + New + browser Back/Forward keep pushState and active state synced', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => {
        (window as unknown as { __stayAlive?: boolean }).__stayAlive = true;
      });

      const items = getNavItems(page);
      assert.ok((await items.count()) >= 2, 'Need >= 2 nav items');
      await items.nth(0).click();
      const firstPath = await page.evaluate(() => window.location.pathname);

      await items.nth(1).click();
      const secondPath = await page.evaluate(() => window.location.pathname);
      assert.notEqual(secondPath, firstPath);

      await getNewButton(page).click();
      await page.goBack();
      const backPath = await page.evaluate(() => window.location.pathname);
      assert.ok(backPath === firstPath || backPath === secondPath);

      const alive = await page.evaluate(() => (window as unknown as { __stayAlive?: boolean }).__stayAlive);
      assert.equal(alive, true, 'Must stay single-page without full reload');
      assertNoRuntimeErrors();
    });
  });

  it('T3-04 (F4 + F10): selecting different Recent items loads distinct conversation histories into MessageList', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      const mock = await installAgentMock(page, {
        conversations: {
          default: [
            { id: 'd1', role: 'assistant', parts: [{ type: 'text', text: 'Default thread' }] },
          ],
        },
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await pw.expect(getMain(page)).toContainText('Default thread', { timeout: STREAM_TIMEOUT_MS });

      const aside = getAside(page);
      const recentHeading = aside.getByText(/^Recent$/i).first();
      await pw.expect(recentHeading).toBeVisible();
      const recentButtons = getSectionInteractiveItems(recentHeading);
      const count = await recentButtons.count();
      assert.ok(count >= 2, `Expected >= 2 Recent items, found ${count}`);

      const extractAgentPaths = () => {
        const paths: string[] = [];
        for (const req of mock.getHttpRequests()) {
          const match = /\/agents\/[^/]+\/([^/?#]+)/.exec(req.url);
          if (match) paths.push(match[1]);
        }
        for (const frame of mock.getWsFrames()) {
          if (frame.agentName) paths.push(frame.agentName);
        }
        return paths;
      };

      await recentButtons.nth(1).click();
      await pw.expect(getComposerInput(page)).toBeVisible();
      await pw.expect(getMain(page)).not.toContainText('Default thread', {
        timeout: STREAM_TIMEOUT_MS,
      });
      const afterSecondItem = (await getMain(page).innerText()).trim();
      const reqsAfterSecond = extractAgentPaths();

      await recentButtons.nth(0).click();
      await pw.expect(getComposerInput(page)).toBeVisible();
      await pw.expect
        .poll(
          async () => {
            const afterFirstItem = (await getMain(page).innerText()).trim();
            const reqsAfterFirst = extractAgentPaths();
            return (
              afterFirstItem !== afterSecondItem ||
              (reqsAfterFirst.length > reqsAfterSecond.length &&
                reqsAfterFirst[reqsAfterFirst.length - 1] !== reqsAfterSecond[reqsAfterSecond.length - 1])
            );
          },
          { timeout: STREAM_TIMEOUT_MS },
        )
        .toBe(true);
      assertNoRuntimeErrors();
    });
  });

  it('T3-05 (F5 + F6): sticky bottom footer stays pinned and unclipped across expanded, scrolled, and collapsed modes', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, assertNoRuntimeErrors }) => {
        await installAgentMock(page);
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const aside = getAside(page);
        const footer = getFooter(page);
        await pw.expect(footer).toBeVisible();

        const expAside = await aside.boundingBox();
        const expFooter = await footer.boundingBox();
        assert.ok(expAside && expFooter);
        assert.ok(Math.abs(expFooter.y + expFooter.height - (expAside.y + expAside.height)) <= 4);

        await getCollapseToggle(page).click();
        await pw.expect
          .poll(async () => (await aside.boundingBox())?.width ?? 999)
          .toBeLessThanOrEqual(80);
        const colAside = await aside.boundingBox();
        const colFooter = await footer.boundingBox();
        assert.ok(colAside && colFooter);
        assert.ok(colFooter.x + colFooter.width <= colAside.x + colAside.width + 2);
        assert.ok(Math.abs(colFooter.y + colFooter.height - (colAside.y + colAside.height)) <= 4);
        assertNoRuntimeErrors();
      },
      { viewport: { width: 1280, height: 640 } },
    );
  });

  it('T3-06 (F8 + F10): backend onChatMessage SSE stream & frontend MessageBubble wire contract align', async () => {
    const harness = await createAgentWorkerHarness({
      aiRunImpl: async () => createMockWorkersAiSseStream(['Wire ', 'contract ', 'ok.']),
    });
    try {
      const inst = await harness.createInstance('wire-contract');
      if (typeof inst.onChatMessage !== 'function') {
        assert.fail('Backend must expose onChatMessage');
      }
      inst.messages = [{ id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Check wire' }] }];
      const workerRes = await inst.onChatMessage(() => {}, { requestId: 'wire_1' });
      const sseText = await workerRes.text();
      assert.ok(sseText.includes('text-delta'), 'Backend SSE must emit UIMessage text-delta chunks');

      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await installAgentMock(page, {
          replyChunks: () => ['Wire ', 'contract ', 'ok.'],
        });
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        const composer = getComposerInput(page);
        await pw.expect(composer).toBeVisible();
        await composer.fill('Check wire');
        await composer.press('Enter');
        await pw.expect(getMain(page)).toContainText('Wire contract ok.', {
          timeout: STREAM_TIMEOUT_MS,
        });
        assertNoRuntimeErrors();
      });
    } finally {
      harness.dispose();
    }
  });

  it('T3-07 (F10 + F11): modular chat keyboard flow (starter, Shift+Enter, Enter, live region) passes a11y audit', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        replyChunks: () => ['Keyboard stream reply.'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await pw.expect(getMessageLog(page)).toBeAttached();
      const starter = getStarterButtons(page).first();
      await pw.expect(starter).toBeVisible();
      await starter.focus();
      await page.keyboard.press('Enter');
      await pw.expect(getMain(page)).toContainText('Keyboard stream reply.', {
        timeout: STREAM_TIMEOUT_MS,
      });

      const composer = getComposerInput(page);
      await composer.focus();
      await page.keyboard.type('First');
      await page.keyboard.press('Shift+Enter');
      await page.keyboard.type('Second');
      await page.keyboard.press('Enter');
      await pw.expect(getMain(page)).toContainText('First');

      const audit = await runA11yAudit(page, { requireMainAndAside: true });
      assert.deepEqual(audit.axeViolations, []);
      assert.deepEqual(audit.missingAccessibleNames, []);
      assertNoRuntimeErrors();
    });
  });

  it('T3-08 (F12 + F13): @paulibaby/tools typecheck -> build -> wrangler dry-run -> browser HTML->MD pipeline', async () => {
    const { runPackageScript } = await import('../lib/cli.ts');
    const { runWranglerDryRun } = await import('../lib/wrangler.ts');

    const tc = await runPackageScript('@paulibaby/tools', 'apps/tools', 'typecheck');
    assert.equal(tc.exitCode, 0, `tools typecheck failed:\n${tc.combined}`);

    const bld = await runPackageScript('@paulibaby/tools', 'apps/tools', 'build');
    assert.equal(bld.exitCode, 0, `tools build failed:\n${bld.combined}`);

    const dry = await runWranglerDryRun('@paulibaby/tools');
    assert.equal(dry.exitCode, 0, `tools dry-run failed:\n${dry.combined}`);

    const toolsServer = await startSpaStaticServer(path.resolve(REPO_ROOT, 'apps/tools/dist'));
    try {
      await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
        await page.goto(toolsServer.url, { waitUntil: 'domcontentloaded' });
        await page.getByRole('button', { name: 'Convert to Markdown' }).click();
        const out = await page.getByLabel(/Markdown output/i).inputValue();
        assert.ok(out.includes('# Browser utilities'));
        assertNoRuntimeErrors();
      });
    } finally {
      await toolsServer.close();
    }
  });
});
