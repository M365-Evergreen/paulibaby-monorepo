import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { normalizeCssColor } from '../lib/a11y.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, withIsolatedPage } from '../lib/playwright.ts';
import {
  getAside,
  getCollapseToggle,
  getFooter,
  getNavItems,
  getNewButton,
  getPrimaryNav,
  getSettingsButton,
  isNavItemActive,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');

describe('Tier 1 — Footer, Rail & Routing Features F5–F7', () => {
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

  // --- F5: Sticky Bottom User/Settings Footer ---
  it('T1-F5-1: footer element is pinned at the bottom of aside at 1440x900', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const aside = getAside(page);
      const footer = getFooter(page);
      await pw.expect(footer).toBeVisible();

      const asideBox = await aside.boundingBox();
      const footerBox = await footer.boundingBox();
      assert.ok(asideBox && footerBox, 'Aside and footer must have valid bounding boxes');
      const asideBottom = asideBox.y + asideBox.height;
      const footerBottom = footerBox.y + footerBox.height;
      assert.ok(
        Math.abs(footerBottom - asideBottom) <= 4,
        `Footer bottom (${footerBottom}) must align with aside bottom (${asideBottom})`,
      );
      assertNoRuntimeErrors();
    });
  });

  it('T1-F5-2: footer remains anchored at bottom of aside when Recent list is scrolled', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await page.setViewportSize({ width: 1440, height: 600 });
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const footer = getFooter(page);
      await pw.expect(footer).toBeVisible();
      const beforeBox = await footer.boundingBox();

      await getAside(page).evaluate((asideEl) => {
        const scrollable = Array.from(asideEl.querySelectorAll('*')).find((el) => {
          const ov = window.getComputedStyle(el).overflowY;
          return (ov === 'auto' || ov === 'scroll') && el.scrollHeight > el.clientHeight;
        });
        if (scrollable) scrollable.scrollTop = scrollable.scrollHeight;
      });

      const afterBox = await footer.boundingBox();
      assert.ok(beforeBox && afterBox, 'Footer bounding boxes must exist');
      assert.ok(
        Math.abs(beforeBox.y - afterBox.y) <= 2,
        `Footer moved vertically from ${beforeBox.y} to ${afterBox.y} during scroll`,
      );
      assertNoRuntimeErrors();
    });
  });

  it('T1-F5-3: footer displays circular avatar/initials, badge + user name, and subtitle', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const footer = getFooter(page);
      await pw.expect(footer).toBeVisible();

      const info = await footer.evaluate((el) => {
        const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
        const hasCircular = Array.from(el.querySelectorAll('*')).some((node) => {
          const style = window.getComputedStyle(node);
          const rect = node.getBoundingClientRect();
          const radius = parseFloat(style.borderTopLeftRadius) || 0;
          return rect.width >= 20 && rect.width <= 64 && radius >= rect.width / 2 - 2;
        });
        return { text, hasCircular };
      });

      assert.equal(info.hasCircular, true, 'Footer must display a circular avatar/initials element');
      assert.ok(info.text.length >= 3, 'Footer must display user name / badge / subtitle text');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F5-4: footer contains visible enabled settings button with accessible name', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const settingsBtn = getSettingsButton(page);
      await pw.expect(settingsBtn).toBeVisible();
      await pw.expect(settingsBtn).toBeEnabled();
      assertNoRuntimeErrors();
    });
  });

  it('T1-F5-5: clicking settings button opens observable settings UI feedback', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const settingsBtn = getSettingsButton(page);
      await pw.expect(settingsBtn).toBeVisible();
      await settingsBtn.click();

      const settingsUi = page
        .locator('[role="dialog"], [aria-label*="settings" i], [data-testid*="settings" i]')
        .or(page.getByRole('heading', { name: /settings/i }))
        .first();
      await pw.expect(settingsUi).toBeVisible();
      assertNoRuntimeErrors();
    });
  });

  // --- F6: Collapsed Icon-Rail Mode ---
  it('T1-F6-1: collapsed icon-rail width is within 48px-76px', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toBeVisible();
      await toggle.click();

      await pw.expect
        .poll(async () => (await getAside(page).boundingBox())?.width ?? 999)
        .toBeLessThanOrEqual(76);
      const box = await getAside(page).boundingBox();
      assert.ok(
        box && box.width >= 48 && box.width <= 76,
        `Expected collapsed rail width between 48px and 76px, got ${box?.width}`,
      );
      assertNoRuntimeErrors();
    });
  });

  it('T1-F6-2: expand toggle remains visible and clickable inside collapsed rail', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const toggle = getCollapseToggle(page);
      await pw.expect(toggle).toBeVisible();
      await toggle.click();

      await pw.expect(toggle).toBeVisible();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');
      const box = await toggle.boundingBox();
      assert.ok(box && box.x >= 0 && box.width > 0, 'Expand toggle must remain inside viewport');
      assertNoRuntimeErrors();
    });
  });

  it('T1-F6-3: + New icon trigger remains visible and accessible in collapsed rail', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      const newBtn = getNewButton(page);
      await pw.expect(newBtn).toBeVisible();
      await pw.expect(newBtn).toBeEnabled();
      assertNoRuntimeErrors();
    });
  });

  it('T1-F6-4: primary nav icons remain visible in collapsed rail while labels are hidden and aria-labels preserved', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      const nav = getPrimaryNav(page);
      await pw.expect(nav).toBeVisible();

      const navTriggers = await nav.evaluate((navEl) => {
        const treeItems = Array.from(navEl.querySelectorAll('[role="treeitem"]'));
        const candidates =
          treeItems.length > 0
            ? treeItems
            : Array.from(navEl.querySelectorAll('a, button'));

        return candidates.map((el, idx) => {
          const style = window.getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          const row = el.matches('[role="treeitem"]')
            ? el.querySelector(':scope > div') ?? el
            : el.closest('[role="treeitem"] > div') ?? el.closest('li') ?? el;
          const svg = row.querySelector('svg');
          const svgStyle = svg ? window.getComputedStyle(svg) : null;
          const svgRect = svg ? svg.getBoundingClientRect() : null;
          const interactive = el.matches('[role="treeitem"]')
            ? el.querySelector('a, button') ?? el
            : el;
          const accName =
            interactive.getAttribute('aria-label')?.trim() ||
            el.getAttribute('aria-label')?.trim() ||
            interactive.getAttribute('title')?.trim() ||
            el.getAttribute('title')?.trim() ||
            (interactive.textContent ?? '').trim();

          return {
            idx,
            visible:
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              rect.width > 0 &&
              rect.height > 0,
            hasVisibleSvg: Boolean(
              svg &&
                svgStyle &&
                svgStyle.display !== 'none' &&
                svgStyle.visibility !== 'hidden' &&
                svgRect &&
                svgRect.width > 0 &&
                svgRect.height > 0,
            ),
            accName,
          };
        });
      });

      const visibleTriggers = navTriggers.filter((t) => t.visible);
      assert.ok(
        visibleTriggers.length >= 2,
        `Expected >= 2 visible collapsed nav triggers, found ${visibleTriggers.length}`,
      );
      for (const trigger of visibleTriggers) {
        assert.equal(trigger.hasVisibleSvg, true, `Collapsed nav item ${trigger.idx} missing visible <svg> icon`);
        assert.ok(trigger.accName.length > 0, `Collapsed nav item ${trigger.idx} missing accessible name`);
      }
      assertNoRuntimeErrors();
    });
  });

  it('T1-F6-5: compact footer/settings trigger stays inside collapsed rail without clipping', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      const asideBox = await getAside(page).boundingBox();
      const footer = getFooter(page);
      await pw.expect(footer).toBeVisible();
      const footerBox = await footer.boundingBox();

      assert.ok(asideBox && footerBox, 'Aside and footer boxes must exist in collapsed mode');
      assert.ok(
        footerBox.x + footerBox.width <= asideBox.x + asideBox.width + 2,
        `Collapsed footer overflows aside width (${footerBox.x + footerBox.width} > ${asideBox.x + asideBox.width})`,
      );
      assertNoRuntimeErrors();
    });
  });

  // --- F7: App.tsx Routing & Token Styling ---
  it('T1-F7-1: clicking nav item updates pathname via history.pushState with zero full reload', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => {
        (window as unknown as { __navMarker?: number }).__navMarker = 42;
      });

      const items = getNavItems(page);
      const count = await items.count();
      assert.ok(count >= 2, 'Need >= 2 nav items');

      const targetHref = await items.nth(1).getAttribute('href');
      await items.nth(1).click();

      const pathname = await page.evaluate(() => window.location.pathname);
      const marker = await page.evaluate(() => (window as unknown as { __navMarker?: number }).__navMarker);
      assert.equal(marker, 42, 'Navigation must happen via pushState without document reload');
      if (targetHref) {
        assert.equal(pathname, targetHref, `Expected pathname ${targetHref}, got ${pathname}`);
      } else {
        assert.notEqual(pathname, '', 'Expected non-empty pathname');
      }
      assertNoRuntimeErrors();
    });
  });

  it('T1-F7-2: browser Back (popstate) restores previous active nav item and content', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const items = getNavItems(page);
      await items.nth(0).click();
      const firstPath = await page.evaluate(() => window.location.pathname);
      await items.nth(1).click();
      const secondPath = await page.evaluate(() => window.location.pathname);
      assert.notEqual(firstPath, secondPath, 'Clicking second nav item must change pathname');

      await page.goBack();
      const restoredPath = await page.evaluate(() => window.location.pathname);
      assert.equal(restoredPath, firstPath, 'goBack() must restore first route pathname');
      await pw.expect.poll(() => isNavItemActive(items.nth(0))).toBe(true);
      assertNoRuntimeErrors();
    });
  });

  it('T1-F7-3: browser Forward (popstate) restores second nav item and URL', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const items = getNavItems(page);
      await items.nth(0).click();
      await items.nth(1).click();
      const secondPath = await page.evaluate(() => window.location.pathname);

      await page.goBack();
      await page.goForward();

      const forwardPath = await page.evaluate(() => window.location.pathname);
      assert.equal(forwardPath, secondPath, 'goForward() must restore second route pathname');
      await pw.expect.poll(() => isNavItemActive(items.nth(1))).toBe(true);
      assertNoRuntimeErrors();
    });
  });

  it('T1-F7-4: direct deep-link load initializes matching nav item active', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      const secondHref = (await getNavItems(page).nth(1).getAttribute('href')) ?? '/item-2';

      await page.goto(`${server.url}${secondHref}`, { waitUntil: 'domcontentloaded' });
      await pw.expect.poll(() => isNavItemActive(getNavItems(page).nth(1))).toBe(true);
      assertNoRuntimeErrors();
    });
  });

  it('T1-F7-5: document.body styles resolve tokens.css (--color-bg-primary, --color-text-primary, --font-sans)', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const computed = await page.evaluate(() => {
        const bodyStyle = window.getComputedStyle(document.body);
        const rootStyle = window.getComputedStyle(document.documentElement);
        return {
          bg: bodyStyle.backgroundColor,
          color: bodyStyle.color,
          font: bodyStyle.fontFamily,
          varBgPrimary: rootStyle.getPropertyValue('--color-bg-primary').trim(),
          varTextPrimary: rootStyle.getPropertyValue('--color-text-primary').trim(),
          varFontSans: rootStyle.getPropertyValue('--font-sans').trim(),
        };
      });

      assert.equal(
        normalizeCssColor(computed.varBgPrimary),
        '#ffffff',
        `Expected --color-bg-primary token to normalize to #ffffff, got ${computed.varBgPrimary}`,
      );
      assert.equal(
        normalizeCssColor(computed.varTextPrimary),
        '#242424',
        `Expected --color-text-primary token to normalize to #242424, got ${computed.varTextPrimary}`,
      );
      assert.ok(computed.varFontSans.length > 0, 'Expected --font-sans token to be defined');
      assert.equal(computed.bg, 'rgb(255, 255, 255)', `Expected body background rgb(255, 255, 255), got ${computed.bg}`);
      assert.equal(computed.color, 'rgb(36, 36, 36)', `Expected body color rgb(36, 36, 36), got ${computed.color}`);
      assert.ok(!/times new roman/i.test(computed.font), `Expected sans-serif font stack, got ${computed.font}`);
      assertNoRuntimeErrors();
    });
  });
});
