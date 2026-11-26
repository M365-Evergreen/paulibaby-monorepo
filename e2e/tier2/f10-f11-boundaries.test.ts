import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { runA11yAudit, verifyKeyboardFocusVisible } from '../lib/a11y.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, STREAM_TIMEOUT_MS, withIsolatedPage } from '../lib/playwright.ts';
import {
  getCollapseToggle,
  getComposerInput,
  getMain,
  getSendButton,
  getStopButton,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');

describe('Tier 2 — Boundary & Negative Cases F10–F11', () => {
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

  // --- F10 Boundaries ---
  it('T2-F10-1: empty and whitespace-only submissions are blocked without sending WS chat frames', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      const mock = await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      const sendBtn = getSendButton(page);
      await pw.expect(composer).toBeVisible();

      if (await sendBtn.isEnabled()) {
        await sendBtn.click();
      }
      await composer.fill('   \n\t  ');
      if (await sendBtn.isEnabled()) {
        await sendBtn.click();
      }
      await composer.press('Enter');

      const chatRequests = mock
        .getWsFrames()
        .filter((f) => f.payload.type === 'cf_agent_use_chat_request');
      assert.equal(chatRequests.length, 0, 'Whitespace-only input must not trigger cf_agent_use_chat_request');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F10-2: Shift+Enter inserts newline without submitting; Enter submits combined multiline message', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      const mock = await installAgentMock(page, {
        replyChunks: (text) => [`Received lines: ${text.replace(/\n/g, '|')}`],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();
      await composer.click();
      await page.keyboard.type('Line 1');
      await page.keyboard.press('Shift+Enter');
      await page.keyboard.type('Line 2');

      const preSubmitReqs = mock
        .getWsFrames()
        .filter((f) => f.payload.type === 'cf_agent_use_chat_request');
      assert.equal(preSubmitReqs.length, 0, 'Shift+Enter must not submit message');

      await page.keyboard.press('Enter');
      await pw.expect(getMain(page)).toContainText('Received lines: Line 1|Line 2', {
        timeout: STREAM_TIMEOUT_MS,
      });
      assertNoRuntimeErrors();
    });
  });

  it('T2-F10-3: 10,000-char prompt and 200-char unbreakable token wrap without breaking layout overflow', async () => {
    const longMessage = `${'Word '.repeat(1900)}${'a'.repeat(200)}`;
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        replyChunks: () => [`Processed ${longMessage.length} chars.`],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();
      await composer.fill(longMessage);
      await composer.press('Enter');

      await pw.expect(getMain(page)).toContainText(`Processed ${longMessage.length} chars.`, {
        timeout: STREAM_TIMEOUT_MS,
      });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      assert.ok(overflow <= 2, `Long message caused horizontal page overflow: ${overflow}px`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F10-4: mocked 401/503 auth-protected storage/AI error shows accessible alert without uncaught pageerror', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, pageErrors }) => {
        await installAgentMock(page, {
          httpError: { status: 401, message: 'Authentication required for remote storage' },
        });
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const composer = getComposerInput(page);
        await pw.expect(composer).toBeVisible();
        await composer.fill('Trigger error');
        await composer.press('Enter');

        const alertEl = page
          .locator('[role="alert"]')
          .or(getMain(page).getByText(/401|unauthorized|error|unavailable|authentication/i))
          .first();
        await pw.expect(alertEl).toBeVisible({ timeout: STREAM_TIMEOUT_MS });
        assert.deepEqual(pageErrors, [], `Uncaught pageerrors on 401: ${pageErrors.join(' | ')}`);
      },
      { ignoreHttpConsoleErrors: true },
    );
  });

  it('T2-F10-5: Stop button cancels active slow stream and restores composer ready state', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      const mock = await installAgentMock(page, {
        chunkDelayMs: 250,
        replyChunks: () => ['Chunk1 ', 'Chunk2 ', 'Chunk3 ', 'Chunk4 ', 'Chunk5 ', 'Chunk6'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();
      await composer.fill('Long stream');
      await composer.press('Enter');

      const stopBtn = getStopButton(page);
      await pw.expect(stopBtn).toBeVisible({ timeout: STREAM_TIMEOUT_MS });
      await stopBtn.click();

      await pw.expect(composer).toBeEnabled({ timeout: STREAM_TIMEOUT_MS });
      const cancelled = mock
        .getWsFrames()
        .some((f) => f.payload.type === 'cf_agent_chat_request_cancel');
      assert.equal(cancelled, true, 'Clicking Stop must emit cf_agent_chat_request_cancel frame');
      assertNoRuntimeErrors();
    });
  });

  // --- F11 Boundaries ---
  it('T2-F11-1: collapsed rail passes accessibility & axe scan with zero critical/serious violations', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toBeVisible();
      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');

      const audit = await runA11yAudit(page, { requireMainAndAside: true });
      assert.deepEqual(audit.axeViolations, [], `Collapsed axe violations: ${JSON.stringify(audit.axeViolations)}`);
      assert.deepEqual(audit.missingAccessibleNames, [], `Missing accessible names: ${audit.missingAccessibleNames.join(', ')}`);
      assert.deepEqual(audit.invalidAriaAttributes, [], `Invalid ARIA attrs: ${audit.invalidAriaAttributes.join(', ')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F11-2: light theme text & controls satisfy WCAG contrast ratio requirements', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await pw.expect(getComposerInput(page)).toBeVisible();

      const audit = await runA11yAudit(page, { requireMainAndAside: true, minContrastRatio: 4.5 });
      assert.deepEqual(audit.contrastIssues, [], `Contrast failures:\n${audit.contrastIssues.join('\n')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F11-3: keyboard-only Tab traversal visits controls across sidebar and main composer', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await pw.expect(getComposerInput(page)).toBeVisible();

      const visitedTags = new Set<string>();
      let reachedAside = false;
      let reachedMain = false;
      for (let i = 0; i < 30; i += 1) {
        await page.keyboard.press('Tab');
        const loc = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el) return null;
          return {
            tag: el.tagName.toLowerCase(),
            inAside: Boolean(el.closest('aside')),
            inMain: Boolean(el.closest('main')),
          };
        });
        if (!loc) continue;
        visitedTags.add(loc.tag);
        if (loc.inAside) reachedAside = true;
        if (loc.inMain) reachedMain = true;
        if (reachedAside && reachedMain) break;
      }
      assert.equal(reachedAside, true, 'Keyboard Tab traversal must reach sidebar controls');
      assert.equal(reachedMain, true, 'Keyboard Tab traversal must reach main chat controls');
      assert.ok(visitedTags.size >= 2, 'Expected multiple distinct interactive control types in Tab order');
      const focusRes = await verifyKeyboardFocusVisible(page, 4);
      assert.deepEqual(focusRes.missingFocusRing, [], `Missing focus ring: ${focusRes.missingFocusRing.join(', ')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F11-4: 503 error state exposes role="alert" / aria-live with zero accessibility violations', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, pageErrors }) => {
        await installAgentMock(page, {
          httpError: { status: 503, message: 'Service temporarily unavailable' },
        });
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const composer = getComposerInput(page);
        await pw.expect(composer).toBeVisible();
        await composer.fill('Test 503');
        await composer.press('Enter');

        const alertEl = page.locator('[role="alert"], [aria-live="assertive"]').first();
        await pw.expect(alertEl).toBeVisible({ timeout: STREAM_TIMEOUT_MS });
        const audit = await runA11yAudit(page, { requireMainAndAside: true });
        assert.deepEqual(audit.axeViolations, [], `Error state axe violations: ${JSON.stringify(audit.axeViolations)}`);
        assert.deepEqual(pageErrors, []);
      },
      { ignoreHttpConsoleErrors: true },
    );
  });

  it('T2-F11-5: apps/agent test script runs Vitest without --passWithNoTests', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(REPO_ROOT, 'apps/agent/package.json'), 'utf8'),
    ) as { scripts?: Record<string, string> };
    const testScript = pkg.scripts?.test ?? '';
    assert.match(testScript, /\bvitest\b/i, 'apps/agent test script must invoke vitest');
    assert.equal(
      testScript.includes('--passWithNoTests'),
      false,
      'apps/agent test script must NOT silently skip via --passWithNoTests',
    );
  });
});
