import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { runA11yAudit, verifyKeyboardFocusVisible } from '../lib/a11y.ts';
import { runPackageScript } from '../lib/cli.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, STREAM_TIMEOUT_MS, withIsolatedPage } from '../lib/playwright.ts';
import {
  getComposerInput,
  getMessageLog,
  getSendButton,
  getStarterButtons,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');

describe('Tier 1 — Modular Chat & A11y Features F10–F11', () => {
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

  // --- F10: Modular Chat UI Components ---
  it('T1-F10-1: empty chat history renders welcome prompt and starter prompt buttons in main', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, { conversations: { default: [] } });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();

      const starters = getStarterButtons(page);
      const count = await starters.count();
      assert.ok(count >= 1, 'Expected at least 1 clickable starter prompt button in empty chat state');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F10-2: clicking a starter prompt sends message and renders streamed assistant reply', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      const mock = await installAgentMock(page, {
        replyChunks: () => ['Starter ', 'response ', 'complete.'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const starter = getStarterButtons(page).first();
      await pw.expect(starter).toBeVisible();
      await starter.click();

      const main = page.locator('main');
      await pw.expect(main).toContainText('Starter response complete.', {
        timeout: STREAM_TIMEOUT_MS,
      });
      const chatReq = mock
        .getWsFrames()
        .find((f) => f.payload.type === 'cf_agent_use_chat_request');
      assert.ok(chatReq, 'Expected cf_agent_use_chat_request over mocked WebSocket');
      const reqBody = ((chatReq.payload.init as { body?: string } | undefined)?.body ?? '');
      const parsedBody = reqBody ? (JSON.parse(reqBody) as { messages?: Array<{ parts?: Array<{ text?: string }>; content?: string }> }) : {};
      const sentUserText =
        parsedBody.messages?.at(-1)?.parts?.find((p) => typeof p.text === 'string')?.text ??
        parsedBody.messages?.at(-1)?.content ??
        '';
      assert.ok(sentUserText.trim().length > 0, 'Starter click must send non-empty user prompt');
      await pw.expect(main).toContainText(sentUserText.trim());
      assertNoRuntimeErrors();
    });
  });

  it('T1-F10-3: typing prompt and clicking Send clears composer and streams assistant reply', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        replyChunks: () => ['Edge routing ', 'uses Workers.'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      const sendBtn = getSendButton(page);
      await pw.expect(composer).toBeVisible();
      await composer.fill('Summarize edge routing');
      await pw.expect(sendBtn).toBeEnabled();
      await sendBtn.click();

      await pw.expect(composer).toHaveValue('');
      const main = page.locator('main');
      await pw.expect(main).toContainText('Summarize edge routing');
      await pw.expect(main).toContainText('Edge routing uses Workers.', {
        timeout: STREAM_TIMEOUT_MS,
      });
      assertNoRuntimeErrors();
    });
  });

  it('T1-F10-4: pressing Enter (without Shift) submits non-empty composer message', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        replyChunks: () => ['Submitted via Enter.'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();
      await composer.fill('Hello via Enter');
      await composer.press('Enter');

      await pw.expect(page.locator('main')).toContainText('Submitted via Enter.', {
        timeout: STREAM_TIMEOUT_MS,
      });
      assertNoRuntimeErrors();
    });
  });

  it('T1-F10-5: Chat UI is implemented as decoupled modular component files rather than hardcoded inline in App.tsx', async () => {
    const chatDir = path.resolve(REPO_ROOT, 'apps/agent/frontend/src/components/Chat');
    const requiredFiles = [
      'ChatContainer.tsx',
      'MessageList.tsx',
      'MessageBubble.tsx',
      'ChatComposer.tsx',
      'ChatEmptyState.tsx',
      'index.ts',
    ];
    for (const file of requiredFiles) {
      assert.equal(
        fs.existsSync(path.join(chatDir, file)),
        true,
        `Expected modular chat component file apps/agent/frontend/src/components/Chat/${file}`,
      );
    }
    const appSource = fs.readFileSync(
      path.resolve(REPO_ROOT, 'apps/agent/frontend/src/App.tsx'),
      'utf8',
    );
    assert.match(appSource, /ChatContainer|components\/Chat|pages\//, 'App.tsx must compose modular chat component(s)');
  });

  // --- F11: apps/agent Functional & A11y Tests ---
  it('T1-F11-1: @paulibaby/agent Vitest functional & a11y test suite passes offline', async () => {
    const res = await runPackageScript('@paulibaby/agent', 'apps/agent', 'test', {
      env: { CLOUDFLARE_API_TOKEN: undefined },
    });
    assert.equal(res.exitCode, 0, `agent Vitest suite failed:\n${res.combined}`);
  });

  it('T1-F11-2: expanded chat view passes automated accessibility & axe audit with zero critical/serious violations', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        conversations: {
          default: [
            { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Audit me' }] },
            { id: 'a1', role: 'assistant', parts: [{ type: 'text', text: 'Audit ready.' }] },
          ],
        },
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await pw.expect(getComposerInput(page)).toBeVisible();

      const audit = await runA11yAudit(page, { requireMainAndAside: true });
      assert.deepEqual(audit.axeViolations, [], `Axe violations: ${JSON.stringify(audit.axeViolations)}`);
      assert.deepEqual(audit.missingAccessibleNames, [], `Missing accessible names: ${audit.missingAccessibleNames.join(', ')}`);
      assert.deepEqual(audit.landmarkIssues, [], `Landmark issues: ${audit.landmarkIssues.join(', ')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T1-F11-3: rendered DOM exposes aside, named nav, main, and visible h1 landmarks', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const audit = await runA11yAudit(page, { requireMainAndAside: true });
      assert.deepEqual(audit.landmarkIssues, [], `Landmark issues: ${audit.landmarkIssues.join(', ')}`);
      assert.ok(audit.ariaSnapshot.includes('navigation'), 'ARIA snapshot must include navigation landmark');
      assert.ok(audit.ariaSnapshot.includes('main'), 'ARIA snapshot must include main landmark');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F11-4: keyboard Tab traversal shows visible :focus-visible ring on interactive controls', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await pw.expect(getComposerInput(page)).toBeVisible();

      const focusResult = await verifyKeyboardFocusVisible(page, 10);
      assert.ok(focusResult.visitedCount >= 5, `Expected >= 5 tabbable controls, reached ${focusResult.visitedCount}`);
      assert.deepEqual(
        focusResult.missingFocusRing,
        [],
        `Controls missing visible focus ring: ${focusResult.missingFocusRing.join(', ')}`,
      );
      assertNoRuntimeErrors();
    });
  });

  it('T1-F11-5: message feed exposes aria-live="polite" or role="log"/"status" for streaming updates', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await pw.expect(getComposerInput(page)).toBeVisible();
      const liveRegion = getMessageLog(page);
      await pw.expect(liveRegion).toBeAttached();
      assertNoRuntimeErrors();
    });
  });
});
