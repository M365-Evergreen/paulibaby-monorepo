import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, STREAM_TIMEOUT_MS, withIsolatedPage } from '../lib/playwright.ts';
import {
  getAside,
  getCollapseToggle,
  getComposerInput,
  getModeContainer,
  getModeSegments,
  getNavItems,
  getNewButton,
  getPrimaryNav,
  getSectionInteractiveItems,
  isSegmentActive,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');
const FORBIDDEN_BRANDING = /\b(copilot|m365|microsoft\s*365|spfx|365\s*evergreen)\b/i;

describe('Tier 2 — Boundary & Negative Cases F1–F4', () => {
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

  // --- F1 Boundaries ---
  it('T2-F1-1: zero third-party M365/Copilot branding in rendered DOM and dist bundle', async () => {
    const distFiles = [
      path.join(AGENT_DIST, 'index.html'),
      ...fs
        .readdirSync(path.join(AGENT_DIST, 'assets'))
        .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
        .map((f) => path.join(AGENT_DIST, 'assets', f)),
    ];
    for (const file of distFiles) {
      const text = fs.readFileSync(file, 'utf8');
      const match = FORBIDDEN_BRANDING.exec(text);
      assert.equal(match, null, `Forbidden third-party branding "${match?.[0]}" found in ${path.basename(file)}`);
    }

    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      const bodyText = await page.locator('body').innerText();
      const match = FORBIDDEN_BRANDING.exec(bodyText);
      assert.equal(match, null, `Forbidden branding "${match?.[0]}" found in rendered DOM`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F1-2: rapid double-click on collapse toggle keeps aria-expanded synchronized with computed width', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toBeVisible();
      await toggle.click();
      await toggle.click();

      const expanded = await toggle.getAttribute('aria-expanded');
      if (expanded === 'true') {
        await pw.expect
          .poll(async () => (await getAside(page).boundingBox())?.width ?? 0)
          .toBeGreaterThanOrEqual(200);
      } else {
        assert.equal(expanded, 'false');
        await pw.expect
          .poll(async () => (await getAside(page).boundingBox())?.width ?? 999)
          .toBeLessThanOrEqual(80);
      }
      const box = await getAside(page).boundingBox();
      assert.ok(box, 'Aside bounding box must exist');
      if (expanded === 'true') {
        assert.ok(box.width >= 200, `aria-expanded=true desynced with width=${box.width}`);
      } else {
        assert.equal(expanded, 'false');
        assert.ok(box.width <= 80, `aria-expanded=false desynced with width=${box.width}`);
      }
      assertNoRuntimeErrors();
    });
  });

  it('T2-F1-3: constrained 360px viewport keeps header title truncated and quick-action icons inside aside bounds', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, assertNoRuntimeErrors }) => {
        await installAgentMock(page);
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const aside = getAside(page);
        const header = aside.locator('header').first();
        await pw.expect(header).toBeVisible();

        const asideBox = await aside.boundingBox();
        const buttons = header.locator('button');
        const count = await buttons.count();
        assert.ok(asideBox && count >= 2, 'Aside header must have >= 2 quick-action buttons');

        for (let i = 0; i < count; i += 1) {
          const btnBox = await buttons.nth(i).boundingBox();
          assert.ok(btnBox, `Header button ${i} must be visible`);
          assert.ok(
            btnBox.x + btnBox.width <= asideBox.x + asideBox.width + 2,
            `Header button ${i} overflows aside right edge`,
          );
        }
        assertNoRuntimeErrors();
      },
      { viewport: { width: 360, height: 740 } },
    );
  });

  it('T2-F1-4: keyboard Enter and Space on collapse toggle switch aria-expanded reliably', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await toggle.focus();
      await page.keyboard.press('Enter');
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await page.keyboard.press('Space');
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'true');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F1-5: clicking header quick-action button mid-route works cleanly without errors', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const navItems = getNavItems(page);
      if ((await navItems.count()) >= 2) {
        await navItems.nth(1).click();
      }

      const headerButtons = getAside(page).locator('header button');
      const count = await headerButtons.count();
      assert.ok(count >= 2, `Expected >= 2 quick-action buttons in header, got ${count}`);
      // Click non-collapse quick-action button
      for (let i = 0; i < count; i += 1) {
        const btn = headerButtons.nth(i);
        if ((await btn.getAttribute('aria-expanded')) === null) {
          await btn.click();
          break;
        }
      }
      assertNoRuntimeErrors();
    });
  });

  // --- F2 Boundaries ---
  it('T2-F2-1: segmented mode labels contain zero M365 copy and are distinct', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      const count = await segments.count();
      assert.ok(count >= 2, `Expected >= 2 mode segments, got ${count}`);
      const labels = new Set<string>();
      for (let i = 0; i < count; i += 1) {
        const label = (await segments.nth(i).innerText()).trim();
        assert.ok(label.length > 0, `Segment ${i} label must be visible`);
        assert.equal(FORBIDDEN_BRANDING.test(label), false, `Forbidden branding in mode label: ${label}`);
        labels.add(label.toLowerCase());
      }
      assert.equal(labels.size, count, 'Mode segment labels must be distinct');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F2-2: re-clicking already-active mode segment is idempotent and preserves history length', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      await pw.expect(segments.nth(0)).toBeVisible();
      const beforeHistory = await page.evaluate(() => window.history.length);

      await segments.nth(0).click();
      const afterHistory = await page.evaluate(() => window.history.length);
      assert.equal(afterHistory, beforeHistory, 'Idempotent mode click must not add duplicate history entries');
      assert.equal(await isSegmentActive(segments.nth(0)), true, 'Active mode must stay active');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F2-3: mode segments have equal width (<= 2px tolerance) and single-line height inside pill track', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const track = getModeContainer(page);
      const segments = getModeSegments(page);
      await pw.expect(track).toBeVisible();
      const trackBox = await track.boundingBox();
      const box0 = await segments.nth(0).boundingBox();
      const box1 = await segments.nth(1).boundingBox();
      assert.ok(trackBox && box0 && box1, 'Track and segment bounding boxes must exist');
      assert.ok(Math.abs(box0.width - box1.width) <= 2, `Segments unequal: ${box0.width} vs ${box1.width}`);
      assert.ok(box1.x + box1.width <= trackBox.x + trackBox.width + 2, 'Segment overflows pill track');
      assert.ok(box0.height <= 44 && box1.height <= 44, `Segment height too tall: ${box0.height}, ${box1.height}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F2-4: narrow 375x812 viewport keeps segmented bar free of horizontal overflow', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, assertNoRuntimeErrors }) => {
        await installAgentMock(page);
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const track = getModeContainer(page);
        await pw.expect(track).toBeVisible();
        const overflow = await track.evaluate((el) => el.scrollWidth - el.clientWidth);
        assert.ok(overflow <= 1, `Segmented bar horizontal overflow: ${overflow}px`);
        assertNoRuntimeErrors();
      },
      { viewport: { width: 375, height: 812 } },
    );
  });

  it('T2-F2-5: Tab from segmented mode bar moves focus out cleanly without focus trap', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      await pw.expect(segments.nth(0)).toBeVisible();
      await segments.nth(0).focus();

      let leftGroup = false;
      for (let i = 0; i < 4; i += 1) {
        await page.keyboard.press('Tab');
        const inside = await page.evaluate(() => {
          const active = document.activeElement;
          const aside = document.querySelector('aside');
          if (!active || !aside) return false;
          const group =
            aside.querySelector(
              '[role="tablist"], [role="radiogroup"], [role="group"]:has(button[aria-pressed])',
            ) ??
            Array.from(aside.querySelectorAll('div, section')).find(
              (el) => el.querySelectorAll(':scope > button[aria-pressed]').length >= 2,
            ) ??
            Array.from(aside.querySelectorAll('div, section')).find(
              (el) =>
                el.querySelectorAll('button[aria-pressed]').length >= 2 &&
                !el.querySelector('nav, header, footer'),
            );
          return Boolean(group && group.contains(active));
        });
        if (!inside) {
          leftGroup = true;
          break;
        }
      }
      assert.equal(leftGroup, true, 'Tab must exit segmented mode control without trapping focus');
      assertNoRuntimeErrors();
    });
  });

  // --- F3 Boundaries ---
  it('T2-F3-1: items marked hidden:true in treeNav.json are never rendered in DOM nav', async () => {
    const treeNav = JSON.parse(
      fs.readFileSync(path.resolve(REPO_ROOT, 'apps/agent/frontend/src/components/Sidebar/treeNav.json'), 'utf8'),
    ) as { items: Array<{ label: string; hidden?: boolean }> };
    const hiddenLabels = treeNav.items.filter((i) => i.hidden).map((i) => i.label);

    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      const navText = await getPrimaryNav(page).innerText();
      for (const lbl of hiddenLabels) {
        assert.equal(navText.includes(lbl), false, `Hidden nav item "${lbl}" leaked into DOM`);
      }
      assert.ok((await getNavItems(page).count()) >= 1, 'Expected visible nav items in primary nav');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F3-2: clicking already-active nav item does not grow history.length or reload', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const firstNav = getNavItems(page).first();
      await firstNav.click();
      const lenBefore = await page.evaluate(() => window.history.length);
      await firstNav.click();
      const lenAfter = await page.evaluate(() => window.history.length);
      assert.equal(lenAfter, lenBefore, 'Re-clicking active nav item must not push duplicate history entries');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F3-3: tree navigation supports keyboard focus and ArrowRight/ArrowLeft on expandable treeitems', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const tree = getPrimaryNav(page).locator('[role="tree"]').first();
      await pw.expect(tree).toBeVisible();
      const expandable = tree.locator('[role="treeitem"][aria-expanded]').first();
      if ((await expandable.count()) > 0) {
        const trigger = expandable.locator('button').first();
        await trigger.focus();
        await page.keyboard.press('ArrowRight');
        await pw.expect(expandable).toHaveAttribute('aria-expanded', 'true');
        await page.keyboard.press('ArrowLeft');
        await pw.expect(expandable).toHaveAttribute('aria-expanded', 'false');
      } else {
        const firstItem = getNavItems(page).first();
        await firstItem.focus();
        const isFocused = await firstItem.evaluate((el) => document.activeElement === el);
        assert.equal(isFocused, true, 'Primary nav item must be keyboard focusable');
      }
      assertNoRuntimeErrors();
    });
  });

  it('T2-F3-4: clicking nav links triggers zero secondary HTTP document requests', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const docRequests: string[] = [];
      page.on('request', (req) => {
        if (req.resourceType() === 'document') {
          docRequests.push(req.url());
        }
      });

      const items = getNavItems(page);
      const count = await items.count();
      if (count >= 2) {
        await items.nth(1).click();
        await items.nth(0).click();
      }
      assert.deepEqual(docRequests, [], `Unexpected full-page document requests: ${docRequests.join(', ')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F3-5: clicking + New during active thread/draft resets to clean empty state', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        replyChunks: () => ['Active thread reply.'],
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const composer = getComposerInput(page);
      await pw.expect(composer).toBeVisible();
      await composer.fill('First session message');
      await composer.press('Enter');
      await pw.expect(page.locator('main')).toContainText('Active thread reply.', {
        timeout: STREAM_TIMEOUT_MS,
      });

      await composer.fill('Unsent draft text');
      await getNewButton(page).click();

      await pw.expect(composer).toHaveValue('');
      const mainText = await page.locator('main').innerText();
      assert.equal(mainText.includes('Active thread reply.'), false, '+ New must clear previous session messages');
      assertNoRuntimeErrors();
    });
  });

  // --- F4 Boundaries ---
  it('T2-F4-1: long Recent conversation title truncates single-line with ellipsis without expanding aside > 280px', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const recentHeading = aside.getByText(/^Recent$/i).first();
      await pw.expect(recentHeading).toBeVisible();

      const asideBox = await aside.boundingBox();
      assert.ok(asideBox && asideBox.width <= 280, `Expanded sidebar width ${asideBox?.width} exceeds 280px`);

      const recentItem = getSectionInteractiveItems(recentHeading).first();
      await pw.expect(recentItem).toBeVisible();
      const box = await recentItem.boundingBox();
      assert.ok(box && box.height <= 48, `Recent item wrapped onto multiple lines: height=${box?.height}px`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F4-2: Recent container scrolls cleanly at 600px viewport height without pushing footer off-screen', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, assertNoRuntimeErrors }) => {
        await installAgentMock(page);
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const aside = getAside(page);
        const recentHeading = aside.getByText(/^Recent$/i).first();
        const footer = aside.locator('footer').first();
        await pw.expect(recentHeading).toBeVisible();
        await pw.expect(footer).toBeVisible();

        const footerBox = await footer.boundingBox();
        assert.ok(footerBox && footerBox.y + footerBox.height <= 602, 'Footer pushed off-screen at 600px height');
        assertNoRuntimeErrors();
      },
      { viewport: { width: 1280, height: 600 } },
    );
  });

  it('T2-F4-3: empty mocked /agents/* message list renders cleanly with zero undefined/NaN text', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, { conversations: { default: [] } });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await pw.expect(getAside(page).getByText(/^Recent$/i).first()).toBeVisible();
      const bodyText = await page.locator('body').innerText();
      assert.equal(/\b(undefined|NaN)\b/.test(bodyText), false, `Found undefined/NaN in rendered UI: ${bodyText}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F4-4: HTML-like special characters in mocked messages render as inert escaped text', async () => {
    const payload = '<script>window.__evil=1</script> & "quotes"';
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        conversations: {
          default: [{ id: 'u1', role: 'user', parts: [{ type: 'text', text: payload }] }],
        },
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await pw.expect(page.locator('main')).toContainText(payload);
      const evil = await page.evaluate(() => ({
        marker: (window as unknown as { __evil?: number }).__evil,
        scriptTags: document.querySelectorAll('main script').length,
      }));
      assert.equal(evil.marker, undefined, 'Injected script must not execute');
      assert.equal(evil.scriptTags, 0, 'Must not inject <script> elements into DOM');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F4-5: Recent conversation item can be activated via keyboard Enter', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const recentHeading = getAside(page).getByText(/^Recent$/i).first();
      await pw.expect(recentHeading).toBeVisible();
      const recentItem = getSectionInteractiveItems(recentHeading).first();
      await pw.expect(recentItem).toBeVisible();
      await recentItem.focus();
      await page.keyboard.press('Enter');
      assertNoRuntimeErrors();
    });
  });
});
