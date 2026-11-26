import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { parseCssColor, relativeLuminance } from '../lib/a11y.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, withIsolatedPage } from '../lib/playwright.ts';
import {
  getAside,
  getCollapseToggle,
  getModeContainer,
  getModeSegments,
  getNavItems,
  getNewButton,
  getPrimaryNav,
  isSegmentActive,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');

describe('Tier 1 — Sidebar Features F1–F4', () => {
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

  // --- F1: Light Collapsible Sidebar Header & Quick Actions ---
  it('T1-F1-1: aside header renders visible non-empty title on light surface (luminance > 0.85)', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      await pw.expect(aside).toBeVisible();

      const headerInfo = await aside.evaluate((el) => {
        const header = el.querySelector('header') ?? el.firstElementChild;
        const asideBg = window.getComputedStyle(el).backgroundColor;
        const headerBg = header ? window.getComputedStyle(header).backgroundColor : asideBg;
        const text = (header?.textContent ?? '').replace(/\s+/g, ' ').trim();
        return { asideBg, headerBg, text, hasHeaderElement: Boolean(el.querySelector('header')) };
      });

      assert.equal(headerInfo.hasHeaderElement, true, 'Sidebar must render a <header> top bar');
      assert.ok(headerInfo.text.length > 0, 'Sidebar header must render a non-empty app title');

      const asideRgb = parseCssColor(headerInfo.asideBg);
      assert.ok(asideRgb, `Could not parse aside backgroundColor: ${headerInfo.asideBg}`);
      assert.ok(
        relativeLuminance(asideRgb) > 0.85,
        `Expected light sidebar luminance > 0.85, got ${relativeLuminance(asideRgb).toFixed(3)} (${headerInfo.asideBg})`,
      );
      assertNoRuntimeErrors();
    });
  });

  it('T1-F1-2: sidebar collapse/expand toggle exists, is enabled, and defaults to aria-expanded="true"', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toBeVisible();
      await pw.expect(toggle).toBeEnabled();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'true');

      const label = await toggle.evaluate(
        (btn) => btn.getAttribute('aria-label')?.trim() || btn.textContent?.trim() || '',
      );
      assert.ok(label.length > 0, 'Collapse toggle button must have a non-empty accessible name');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F1-3: clicking collapse toggle shrinks aside to collapsed rail (<= 80px) with aria-expanded="false"', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toBeVisible();
      await toggle.click();

      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');
      const box = await aside.boundingBox();
      assert.ok(box && box.width > 0 && box.width <= 80, `Expected collapsed width <= 80px, got ${box?.width}`);
      assertNoRuntimeErrors();
    });
  });

  it('T1-F1-4: clicking collapsed toggle again expands aside (>= 220px) with aria-expanded="true"', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toBeVisible();
      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'true');

      const box = await aside.boundingBox();
      assert.ok(box && box.width >= 220, `Expected expanded width >= 220px, got ${box?.width}`);
      assertNoRuntimeErrors();
    });
  });

  it('T1-F1-5: header renders at least 2 quick-action buttons with non-empty accessible names', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const header = getAside(page).locator('header').first();
      await pw.expect(header).toBeVisible();
      const buttons = header.locator('button');
      const count = await buttons.count();
      assert.ok(count >= 2, `Expected >= 2 quick-action buttons in header, found ${count}`);

      for (let i = 0; i < count; i += 1) {
        const name = await buttons.nth(i).evaluate(
          (el) => el.getAttribute('aria-label')?.trim() || el.textContent?.trim() || '',
        );
        assert.ok(name.length > 0, `Header button index ${i} missing accessible name`);
      }
      assertNoRuntimeErrors();
    });
  });

  // --- F2: Segmented Mode Toggle Bar ---
  it('T1-F2-1: segmented mode bar renders >= 2 side-by-side mode buttons inside rounded pill container', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const container = getModeContainer(page);
      await pw.expect(container).toBeVisible();

      const radius = await container.evaluate((el) => parseFloat(window.getComputedStyle(el).borderTopLeftRadius) || 0);
      assert.ok(radius > 4, `Expected pill container border-radius > 4px, got ${radius}px`);

      const segments = getModeSegments(page);
      const count = await segments.count();
      assert.ok(count >= 2, `Expected >= 2 mode segments, found ${count}`);

      const box0 = await segments.nth(0).boundingBox();
      const box1 = await segments.nth(1).boundingBox();
      assert.ok(box0 && box1, 'Mode segments must have valid bounding boxes');
      assert.ok(Math.abs(box0.y - box1.y) < 10, 'Mode segments must be laid out side-by-side');
      assert.ok(box1.x > box0.x, 'Second segment must be positioned to the right of first segment');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F2-2: exactly one mode segment is initially active with contrasting background', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      const count = await segments.count();
      assert.ok(count >= 2, 'Expected >= 2 mode segments');

      let activeCount = 0;
      let activeBg = '';
      let inactiveBg = '';
      for (let i = 0; i < count; i += 1) {
        const seg = segments.nth(i);
        const active = await isSegmentActive(seg);
        const bg = await seg.evaluate((el) => window.getComputedStyle(el).backgroundColor);
        if (active) {
          activeCount += 1;
          activeBg = bg;
        } else {
          inactiveBg = bg;
        }
      }

      assert.equal(activeCount, 1, `Expected exactly 1 active segment, got ${activeCount}`);
      assert.notEqual(activeBg, inactiveBg, 'Active segment background must visually differ from inactive segment');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F2-3: clicking second mode segment activates it and deactivates first', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      await pw.expect(segments.nth(1)).toBeVisible();
      await segments.nth(1).click();

      assert.equal(await isSegmentActive(segments.nth(0)), false, 'First segment should become inactive');
      assert.equal(await isSegmentActive(segments.nth(1)), true, 'Second segment should become active');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F2-4: clicking back to first mode segment restores active state', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      await pw.expect(segments.nth(1)).toBeVisible();
      await segments.nth(1).click();
      await segments.nth(0).click();

      assert.equal(await isSegmentActive(segments.nth(0)), true, 'First segment should be active again');
      assert.equal(await isSegmentActive(segments.nth(1)), false, 'Second segment should be inactive');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F2-5: mode segment can be switched using keyboard only', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const segments = getModeSegments(page);
      await pw.expect(segments.nth(0)).toBeVisible();
      await segments.nth(0).focus();
      await page.keyboard.press('ArrowRight');
      if (!(await isSegmentActive(segments.nth(1)))) {
        await segments.nth(1).focus();
        await page.keyboard.press('Enter');
      }

      assert.equal(await isSegmentActive(segments.nth(1)), true, 'Second segment should activate via keyboard');
      assertNoRuntimeErrors();
    });
  });

  // --- F3: Highlighted + New Button & Vertical Icon+Label Nav List ---
  it('T1-F3-1: highlighted + New button with SVG icon sits above primary nav list', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const newBtn = getNewButton(page);
      const nav = getPrimaryNav(page);
      await pw.expect(newBtn).toBeVisible();
      await pw.expect(nav).toBeVisible();

      const hasSvg = (await newBtn.locator('svg').count()) > 0;
      assert.equal(hasSvg, true, '+ New button must contain an SVG icon');

      const newBox = await newBtn.boundingBox();
      const navBox = await nav.boundingBox();
      assert.ok(newBox && navBox, 'Bounding boxes must exist for + New and nav');
      assert.ok(newBox.y < navBox.y, '+ New button must be positioned above primary nav list');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F3-2: clicking + New resets main view to fresh session / empty state', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page, {
        conversations: {
          default: [
            { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Prior question' }] },
            { id: 'a1', role: 'assistant', parts: [{ type: 'text', text: 'Prior answer' }] },
          ],
        },
      });
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const newBtn = getNewButton(page);
      await pw.expect(newBtn).toBeVisible();
      await newBtn.click();

      const mainText = await page.locator('main').innerText();
      assert.ok(!mainText.includes('Prior answer'), 'Expected + New to clear/reset active thread view');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F3-3: primary nav renders visible items vertically stacked with min-height >= 32px', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const items = getNavItems(page);
      const count = await items.count();
      assert.ok(count >= 2, `Expected >= 2 primary nav items, found ${count}`);

      let prevY = -1;
      for (let i = 0; i < count; i += 1) {
        const box = await items.nth(i).boundingBox();
        assert.ok(box, `Nav item ${i} must have bounding box`);
        assert.ok(box.height >= 32, `Nav item ${i} height ${box.height}px < 32px`);
        assert.ok(box.y > prevY, `Nav item ${i} y=${box.y} must be strictly below previous y=${prevY}`);
        prevY = box.y;
      }
      assertNoRuntimeErrors();
    });
  });

  it('T1-F3-4: each primary nav item renders a leading SVG icon alongside visible text label', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const items = getNavItems(page);
      const count = await items.count();
      assert.ok(count >= 2, `Expected >= 2 nav items, found ${count}`);

      for (let i = 0; i < count; i += 1) {
        const item = items.nth(i);
        const svgCount = await item.locator('svg').count();
        assert.ok(svgCount > 0, `Nav item ${i} missing leading <svg> icon`);
        const svgBox = await item.locator('svg').first().boundingBox();
        assert.ok(svgBox && svgBox.width > 0, `Nav item ${i} <svg> has zero width`);
        const text = (await item.innerText()).trim();
        assert.ok(text.length > 0, `Nav item ${i} missing visible label text`);
      }
      assertNoRuntimeErrors();
    });
  });

  it('T1-F3-5: clicking non-active primary nav item moves aria-current="page" / aria-selected="true"', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const items = getNavItems(page);
      const count = await items.count();
      assert.ok(count >= 2, 'Need >= 2 nav items');

      const second = items.nth(1);
      await second.click();
      const ariaCurrent = await second.getAttribute('aria-current');
      const treeItemSelected = await second
        .locator('xpath=ancestor-or-self::*[@role="treeitem"][1]')
        .getAttribute('aria-selected')
        .catch(() => null);
      assert.ok(
        ariaCurrent === 'page' || treeItemSelected === 'true',
        `Expected active indicator on clicked nav item (aria-current=${ariaCurrent}, aria-selected=${treeItemSelected})`,
      );
      assertNoRuntimeErrors();
    });
  });

  // --- F4: Grouped Sidebar Sections (Pinned, Projects, Recent) ---
  it('T1-F4-1: sidebar displays muted headings for Pinned, Projects, and Recent', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      for (const headingText of ['Pinned', 'Projects', 'Recent']) {
        const heading = aside.getByText(new RegExp(`^${headingText}$`, 'i')).first();
        await pw.expect(heading).toBeVisible();
        const color = await heading.evaluate((el) => window.getComputedStyle(el).color);
        const rgb = parseCssColor(color);
        assert.ok(rgb, `Unable to parse heading color: ${color}`);
        assert.ok(rgb.r > 60 && rgb.g > 60 && rgb.b > 60, `Expected muted secondary color for ${headingText}, got ${color}`);
      }
      assertNoRuntimeErrors();
    });
  });

  it('T1-F4-2: Pinned section renders clickable items with icons and labels', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const pinnedHeading = aside.getByText(/^Pinned$/i).first();
      await pw.expect(pinnedHeading).toBeVisible();
      const sectionItems = pinnedHeading
        .locator('xpath=following-sibling::*[1]//button | xpath=following-sibling::*[1]//a | xpath=ancestor::section[1]//button | xpath=ancestor::section[1]//a');
      const count = await sectionItems.count();
      assert.ok(count >= 1, 'Expected at least 1 item under Pinned section');
      assert.ok((await sectionItems.first().locator('svg').count()) > 0, 'Pinned item must include icon');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F4-3: Projects section renders clickable project item(s) with icon and label', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const projectsHeading = aside.getByText(/^Projects$/i).first();
      await pw.expect(projectsHeading).toBeVisible();
      const sectionItems = projectsHeading
        .locator('xpath=following-sibling::*[1]//button | xpath=following-sibling::*[1]//a | xpath=ancestor::section[1]//button | xpath=ancestor::section[1]//a');
      const count = await sectionItems.count();
      assert.ok(count >= 1, 'Expected at least 1 item under Projects section');
      assert.ok((await sectionItems.first().locator('svg').count()) > 0, 'Project item must include icon');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F4-4: Recent section renders inside a dedicated scrollable container above footer', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const recentHeading = aside.getByText(/^Recent$/i).first();
      await pw.expect(recentHeading).toBeVisible();

      const overflowY = await recentHeading.evaluate((el) => {
        let cur: HTMLElement | null = el.parentElement;
        while (cur && cur.tagName.toLowerCase() !== 'aside') {
          const ov = window.getComputedStyle(cur).overflowY;
          if (ov === 'auto' || ov === 'scroll') return ov;
          cur = cur.parentElement;
        }
        const sibling = el.nextElementSibling;
        return sibling ? window.getComputedStyle(sibling).overflowY : 'visible';
      });
      assert.ok(overflowY === 'auto' || overflowY === 'scroll', `Expected Recent container overflow-y auto/scroll, got ${overflowY}`);
      assertNoRuntimeErrors();
    });
  });

  it('T1-F4-5: clicking a Pinned or Recent item updates active context without full page reload', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => {
        (window as unknown as { __spaMarker?: string }).__spaMarker = 'alive';
      });

      const aside = getAside(page);
      const recentHeading = aside.getByText(/^Recent$/i).first();
      await pw.expect(recentHeading).toBeVisible();
      const recentBtn = recentHeading
        .locator('xpath=following-sibling::*[1]//button | xpath=following-sibling::*[1]//a | xpath=ancestor::section[1]//button | xpath=ancestor::section[1]//a')
        .first();
      await pw.expect(recentBtn).toBeVisible();
      await recentBtn.click();

      const marker = await page.evaluate(() => (window as unknown as { __spaMarker?: string }).__spaMarker);
      assert.equal(marker, 'alive', 'Clicking Recent item must not cause a full browser reload');
      assertNoRuntimeErrors();
    });
  });
});
