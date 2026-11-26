import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { runA11yAudit, verifyKeyboardFocusVisible } from '../lib/a11y.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, STREAM_TIMEOUT_MS, withIsolatedPage } from '../lib/playwright.ts';
import {
  getAside,
  getCollapseToggle,
  getComposerInput,
  getMain,
  getModeSegments,
  getNavItems,
  getNewButton,
  getSettingsButton,
  getStarterButtons,
  getStopButton,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');

describe('Tier 4 — Real-World Agent Application Scenarios (T4-01, T4-02, T4-04, T4-08)', () => {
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

  it('T4-01: Full User Chat Session Lifecycle (empty -> starter -> streaming -> Enter -> + New -> Recent -> collapse -> nav -> popstate -> expand)', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      let turn = 0;
      await installAgentMock(page, {
        replyChunks: (text) => {
          turn += 1;
          return [`Turn ${turn}: `, `answered "${text.slice(0, 30)}".`];
        },
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      // 1. Light theme & empty state
      const bodyBg = await page.evaluate(() => window.getComputedStyle(document.body).backgroundColor);
      assert.equal(bodyBg, 'rgb(255, 255, 255)');
      const starter = getStarterButtons(page).first();
      await pw.expect(starter).toBeVisible();

      // 2. Click starter & observe streaming
      await starter.click();
      await pw.expect(getMain(page)).toContainText('Turn 1:', { timeout: STREAM_TIMEOUT_MS });

      // 3. Follow-up via Enter
      const composer = getComposerInput(page);
      await composer.fill('Follow-up question');
      await composer.press('Enter');
      await pw.expect(getMain(page)).toContainText('Turn 2:', { timeout: STREAM_TIMEOUT_MS });

      // 4. + New resets thread
      await getNewButton(page).click();
      const afterNew = await getMain(page).innerText();
      assert.equal(afterNew.includes('Turn 2:'), false);

      // 5. Switch to Recent item
      const recentHeading = getAside(page).getByText(/^Recent$/i).first();
      await pw.expect(recentHeading).toBeVisible();
      const recentBtn = recentHeading
        .locator('xpath=following-sibling::*[1]//button | xpath=following-sibling::*[1]//a | xpath=ancestor::section[1]//button | xpath=ancestor::section[1]//a')
        .first();
      await recentBtn.click();

      // 6. Collapse sidebar -> navigate -> Back (popstate) -> expand
      const toggle = getCollapseToggle(page);
      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');

      const navItems = getNavItems(page);
      assert.ok((await navItems.count()) >= 2);
      await navItems.nth(0).click();
      const p0 = await page.evaluate(() => window.location.pathname);
      await navItems.nth(1).click();
      await page.goBack();
      assert.equal(await page.evaluate(() => window.location.pathname), p0);

      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'true');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 2);
      assertNoRuntimeErrors();
    });
  });

  it('T4-02: Auth-Protected Remote Storage / AI Outage (401) & Session Recovery', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, pageErrors }) => {
        const mock = await installAgentMock(page, {
          httpError: { status: 401, message: 'Unauthorized remote R2/D1 access' },
        });
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const composer = getComposerInput(page);
        await pw.expect(composer).toBeVisible();
        await composer.fill('First try while locked');
        await composer.press('Enter');

        const errorAlert = page
          .locator('[role="alert"]')
          .or(getMain(page).getByText(/401|unauthorized|error|unavailable/i))
          .first();
        await pw.expect(errorAlert).toBeVisible({ timeout: STREAM_TIMEOUT_MS });

        // Restore session auth & reload/retry
        mock.setHttpError(null);
        await page.reload({ waitUntil: 'domcontentloaded' });
        const recoveredComposer = getComposerInput(page);
        await pw.expect(recoveredComposer).toBeVisible();
        await recoveredComposer.fill('Retry after auth restore');
        await recoveredComposer.press('Enter');

        await pw.expect(getMain(page)).toContainText('handled "Retry after auth restore".', {
          timeout: STREAM_TIMEOUT_MS,
        });
        assert.deepEqual(pageErrors, []);
      },
      { ignoreHttpConsoleErrors: true },
    );
  });

  it('T4-04: Accessibility & Responsive Multi-Viewport Keyboard Audit (1440x900 expanded, collapsed, 390x844)', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        conversations: {
          default: [
            { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Check a11y' }] },
            { id: 'a1', role: 'assistant', parts: [{ type: 'text', text: 'Checking landmarks and contrast.' }] },
          ],
        },
      });

      // (a) 1440x900 expanded
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await pw.expect(getComposerInput(page)).toBeVisible();
      const auditExpanded = await runA11yAudit(page, { requireMainAndAside: true });
      assert.deepEqual(auditExpanded.axeViolations, []);
      assert.deepEqual(auditExpanded.landmarkIssues, []);
      assert.deepEqual(auditExpanded.missingAccessibleNames, []);
      assert.ok(auditExpanded.horizontalOverflowPx <= 1);
      const focusCheck = await verifyKeyboardFocusVisible(page, 6);
      assert.deepEqual(focusCheck.missingFocusRing, []);

      // (b) 1440x900 collapsed
      await getCollapseToggle(page).click();
      await pw.expect(getCollapseToggle(page)).toHaveAttribute('aria-expanded', 'false');
      const auditCollapsed = await runA11yAudit(page, { requireMainAndAside: true });
      assert.deepEqual(auditCollapsed.axeViolations, []);
      assert.deepEqual(auditCollapsed.missingAccessibleNames, []);
      assert.ok(auditCollapsed.horizontalOverflowPx <= 1);

      // (c) 390x844 mobile viewport
      await page.setViewportSize({ width: 390, height: 844 });
      const auditMobile = await runA11yAudit(page, { requireMainAndAside: true });
      assert.deepEqual(auditMobile.axeViolations, []);
      assert.ok(
        auditMobile.horizontalOverflowPx <= 2,
        `Mobile 390px horizontal overflow: ${auditMobile.horizontalOverflowPx}px`,
      );
      assertNoRuntimeErrors();
    });
  });

  it('T4-08: Rapid State Switching & Stream Interruption Stress Workload', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      const mock = await installAgentMock(page, {
        chunkDelayMs: 200,
        replyChunks: (text) =>
          text.length > 500
            ? ['Long prompt ', 'processed cleanly.']
            : ['Slow1 ', 'Slow2 ', 'ORPHAN_CHUNK_SHOULD_NOT_LEAK'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      // 1. Start slow stream and cancel
      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();
      await composer.fill('Start slow stream');
      await composer.press('Enter');

      const stopBtn = getStopButton(page);
      await pw.expect(stopBtn).toBeVisible({ timeout: STREAM_TIMEOUT_MS });
      await stopBtn.click();

      // 2. Immediately switch Recent, toggle mode, double-toggle collapse, open/close settings
      const recentHeading = getAside(page).getByText(/^Recent$/i).first();
      await pw.expect(recentHeading).toBeVisible();
      const recentBtn = recentHeading
        .locator('xpath=following-sibling::*[1]//button | xpath=following-sibling::*[1]//a | xpath=ancestor::section[1]//button | xpath=ancestor::section[1]//a')
        .first();
      await recentBtn.click();

      const segments = getModeSegments(page);
      await segments.nth(1).click();
      await segments.nth(0).click();

      const toggle = getCollapseToggle(page);
      await toggle.click();
      await toggle.click();

      const settingsBtn = getSettingsButton(page);
      await settingsBtn.click();
      await page.keyboard.press('Escape');

      // 3. Start + New chat with 2,000-char prompt and fast streaming
      await mock.setChunkDelayMs(15);
      await getNewButton(page).click();
      const bigPrompt = 'Edge workload '.repeat(150);
      await composer.fill(bigPrompt);
      await composer.press('Enter');

      await pw.expect(getMain(page)).toContainText('Long prompt processed cleanly.', {
        timeout: STREAM_TIMEOUT_MS,
      });
      const mainText = await getMain(page).innerText();
      assert.equal(
        mainText.includes('ORPHAN_CHUNK_SHOULD_NOT_LEAK'),
        false,
        'Cancelled stream chunks leaked into new chat session',
      );
      assertNoRuntimeErrors();
    });
  });
});
