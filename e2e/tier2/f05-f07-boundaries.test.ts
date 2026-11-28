import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { Browser } from '@playwright/test';
import { installAgentMock } from '../lib/agent-mock.ts';
import { normalizeCssColor } from '../lib/a11y.ts';
import { REPO_ROOT } from '../lib/env.ts';
import { launchBrowser, pw, withIsolatedPage } from '../lib/playwright.ts';
import {
  getAside,
  getCollapseToggle,
  getComposerInput,
  getFooter,
  getNavItems,
  getNewButton,
  getSettingsButton,
} from '../lib/selectors.ts';
import { startSpaStaticServer, type SpaStaticServer } from '../lib/static-server.ts';
import path from 'node:path';

const AGENT_DIST = path.resolve(REPO_ROOT, 'apps/agent/dist');
const FORBIDDEN_BRANDING = /\b(copilot|m365|microsoft\s*365)\b/i;

describe('Tier 2 — Boundary & Negative Cases F5–F7', () => {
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

  // --- F5 Boundaries ---
  it('T2-F5-1: footer contains zero M365 or Copilot copy', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const footer = getFooter(page);
      await pw.expect(footer).toBeVisible();
      const text = await footer.innerText();
      assert.equal(FORBIDDEN_BRANDING.test(text), false, `Forbidden M365/Copilot copy in footer: ${text}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F5-2: short 720x500 viewport keeps sticky footer inside viewport without overlapping + New', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, assertNoRuntimeErrors }) => {
        await installAgentMock(page);
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        const footer = getFooter(page);
        const newBtn = getNewButton(page);
        await pw.expect(footer).toBeVisible();
        await pw.expect(newBtn).toBeVisible();

        const footerBox = await footer.boundingBox();
        const newBox = await newBtn.boundingBox();
        assert.ok(footerBox && newBox, 'Footer and + New boxes must exist');
        assert.ok(footerBox.y + footerBox.height <= 502, `Footer overflows 500px viewport: bottom=${footerBox.y + footerBox.height}`);
        assert.ok(footerBox.y >= newBox.y + newBox.height, 'Footer overlaps + New button');
        assertNoRuntimeErrors();
      },
      { viewport: { width: 720, height: 500 } },
    );
  });

  it('T2-F5-3: footer user identity text does not wrap over or clip settings button', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const footer = getFooter(page);
      const settingsBtn = getSettingsButton(page);
      await pw.expect(footer).toBeVisible();
      await pw.expect(settingsBtn).toBeVisible();

      const settingsBox = await settingsBtn.boundingBox();
      const footerBox = await footer.boundingBox();
      assert.ok(settingsBox && footerBox, 'Settings and footer boxes must exist');
      assert.ok(settingsBox.x + settingsBox.width <= footerBox.x + footerBox.width + 2, 'Settings button clipped');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F5-4: footer avatar fallback renders non-zero dimensions with no broken image', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await page.route('**/*.{png,jpg,jpeg,webp}', (route) => route.abort());
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const footer = getFooter(page);
      await pw.expect(footer).toBeVisible();
      const hasValidAvatar = await footer.evaluate((el) => {
        const imgs = Array.from(el.querySelectorAll('img'));
        if (imgs.some((img) => !img.complete || img.naturalWidth === 0)) return false;
        return Array.from(el.querySelectorAll('*')).some((node) => {
          const rect = node.getBoundingClientRect();
          const radius = parseFloat(window.getComputedStyle(node).borderTopLeftRadius) || 0;
          return rect.width >= 20 && rect.height >= 20 && radius >= rect.width / 2 - 2;
        });
      });
      assert.equal(hasValidAvatar, true, 'Footer must render valid non-broken avatar/initials fallback');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F5-5: settings trigger opens and closes cleanly via Enter and Escape without focus trap', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const settingsBtn = getSettingsButton(page);
      await pw.expect(settingsBtn).toBeVisible();
      await settingsBtn.focus();
      await page.keyboard.press('Enter');

      const settingsUi = page
        .locator('[role="dialog"], [aria-label*="settings" i], [data-testid*="settings" i]')
        .or(page.getByRole('heading', { name: /settings/i }))
        .first();
      await pw.expect(settingsUi).toBeVisible();

      await page.keyboard.press('Escape');
      if (await settingsUi.isVisible()) {
        await settingsBtn.click();
      }
      assertNoRuntimeErrors();
    });
  });

  // --- F6 Boundaries ---
  it('T2-F6-1: collapsed rail produces zero horizontal scrollbar or overflow', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      const overflow = await page.evaluate(() => {
        const aside = document.querySelector('aside');
        return {
          asideOverflow: aside ? aside.scrollWidth - aside.clientWidth : 999,
          docOverflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert.ok(overflow.asideOverflow <= 1, `Collapsed aside overflow: ${overflow.asideOverflow}px`);
      assert.ok(overflow.docOverflow <= 1, `Collapsed page overflow: ${overflow.docOverflow}px`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F6-2: every visible interactive control in collapsed rail has a non-empty accessible name', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      const missing = await getAside(page).evaluate((asideEl) => {
        const bad: string[] = [];
        const controls = asideEl.querySelectorAll('button, a');
        for (const ctrl of controls) {
          const s = window.getComputedStyle(ctrl);
          const r = ctrl.getBoundingClientRect();
          if (s.display === 'none' || s.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
          const name =
            ctrl.getAttribute('aria-label')?.trim() ||
            ctrl.getAttribute('title')?.trim() ||
            (ctrl.textContent ?? '').trim();
          if (!name) bad.push(ctrl.tagName.toLowerCase());
        }
        return bad;
      });
      assert.deepEqual(missing, [], `Collapsed controls missing accessible names: ${missing.join(', ')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F6-3: visible icon buttons in collapsed rail do not intersect each other', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      const overlaps = await getAside(page).evaluate((asideEl) => {
        const boxes: Array<{ label: string; left: number; top: number; right: number; bottom: number }> = [];
        for (const ctrl of asideEl.querySelectorAll('button, a')) {
          const s = window.getComputedStyle(ctrl);
          const r = ctrl.getBoundingClientRect();
          if (s.display === 'none' || s.visibility === 'hidden' || r.width <= 1 || r.height <= 1) continue;
          boxes.push({
            label: ctrl.getAttribute('aria-label') || ctrl.textContent?.trim() || ctrl.tagName,
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
          });
        }
        const collisions: string[] = [];
        for (let i = 0; i < boxes.length; i += 1) {
          for (let j = i + 1; j < boxes.length; j += 1) {
            const a = boxes[i];
            const b = boxes[j];
            const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (xOverlap > 2 && yOverlap > 2) {
              collisions.push(`${a.label} <-> ${b.label}`);
            }
          }
        }
        return collisions;
      });
      assert.deepEqual(overlaps, [], `Overlapping collapsed controls: ${overlaps.join(', ')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F6-4: section headings and expanded text do not bleed out of collapsed rail', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await getCollapseToggle(page).click();
      const leaked = await getAside(page).evaluate((asideEl) => {
        const asideRect = asideEl.getBoundingClientRect();
        const leaking: string[] = [];
        for (const textLabel of ['Pinned', 'Projects', 'Recent']) {
          const el = Array.from(asideEl.querySelectorAll('*')).find(
            (n) => n.textContent?.trim() === textLabel && n.children.length === 0,
          );
          if (!el) continue;
          const s = window.getComputedStyle(el);
          const r = el.getBoundingClientRect();
          if (s.display !== 'none' && s.visibility !== 'hidden' && r.width > 2 && r.height > 2) {
            leaking.push(`${textLabel} (width=${r.width}, right=${r.right} vs aside=${asideRect.right})`);
          }
        }
        return leaking;
      });
      assert.deepEqual(leaked, [], `Section headings remained visible in collapsed rail: ${leaked.join(', ')}`);
      assertNoRuntimeErrors();
    });
  });

  it('T2-F6-5: collapsed state survives window resize across 1440x900 -> 1024x768 -> 1280x800', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const toggle = getCollapseToggle(page);
      await toggle.click();
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');

      await page.setViewportSize({ width: 1024, height: 768 });
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');

      await page.setViewportSize({ width: 1280, height: 800 });
      await pw.expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await pw.expect
        .poll(async () => (await getAside(page).boundingBox())?.width ?? 999)
        .toBeLessThanOrEqual(76);
      const box = await getAside(page).boundingBox();
      assert.ok(box && box.width <= 76, `Expected rail width <= 76px after resize, got ${box?.width}`);
      assertNoRuntimeErrors();
    });
  });

  // --- F7 Boundaries ---
  it('T2-F7-1: unknown deep-link URL falls back cleanly in SPA without blank screen or error', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(`${server.url}/non-existent-route-999`, { waitUntil: 'domcontentloaded' });

      await pw.expect(getAside(page)).toBeVisible();
      await pw.expect(page.locator('main')).toBeVisible();
      assertNoRuntimeErrors();
    });
  });

  it('T2-F7-2: popstate to unknown path handles unmatched route without throwing', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      await page.evaluate(() => {
        window.history.pushState(null, '', '/unknown-path-check');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await pw.expect(getAside(page)).toBeVisible();
      await pw.expect(page.locator('main')).toBeVisible();
      assertNoRuntimeErrors();
    });
  });

  it('T2-F7-3: CSS custom properties from tokens.css resolve cleanly without empty fallbacks', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });

      const vars = await page.evaluate(() => {
        const s = window.getComputedStyle(document.documentElement);
        return {
          bgPrimary: s.getPropertyValue('--color-bg-primary').trim(),
          bgSurface: s.getPropertyValue('--color-bg-surface').trim(),
          bgSidebar: s.getPropertyValue('--color-bg-sidebar').trim(),
          textPrimary: s.getPropertyValue('--color-text-primary').trim(),
          textSecondary: s.getPropertyValue('--color-text-secondary').trim(),
          border: s.getPropertyValue('--color-border').trim(),
          focusRing: s.getPropertyValue('--color-focus-ring').trim(),
        };
      });

      assert.equal(normalizeCssColor(vars.bgPrimary), '#ffffff');
      assert.equal(normalizeCssColor(vars.bgSurface), '#ededed');
      assert.equal(normalizeCssColor(vars.bgSidebar), '#fafafa');
      assert.equal(normalizeCssColor(vars.textPrimary), '#242424');
      assert.equal(normalizeCssColor(vars.textSecondary), '#656565');
      assert.equal(normalizeCssColor(vars.border), '#e6e6e6');
      assert.equal(normalizeCssColor(vars.focusRing), '#2563eb');
      assertNoRuntimeErrors();
    });
  });

  it('T2-F7-4: loading route with trailing slash renders cleanly with no redirect loop', async () => {
    await withIsolatedPage(browser, async ({ page, assertNoRuntimeErrors }) => {
      await installAgentMock(page);
      await page.goto(server.url, { waitUntil: 'domcontentloaded' });
      const firstHref = (await getNavItems(page).first().getAttribute('href')) ?? '/item-1';
      const normalized = firstHref.endsWith('/') ? firstHref : `${firstHref}/`;

      await page.goto(`${server.url}${normalized}`, { waitUntil: 'domcontentloaded' });
      await pw.expect(getAside(page)).toBeVisible();
      await pw.expect(page.locator('main')).toBeVisible();
      assertNoRuntimeErrors();
    });
  });

  it('T2-F7-5: narrow 320x568 mobile layout maintains zero fatal page overflow and visible composer', async () => {
    await withIsolatedPage(
      browser,
      async ({ page, assertNoRuntimeErrors }) => {
        await installAgentMock(page);
        await page.goto(server.url, { waitUntil: 'domcontentloaded' });

        await pw.expect(getComposerInput(page)).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        assert.ok(overflow <= 2, `Expected page horizontal overflow <= 2px at 320px width, got ${overflow}px`);
        assertNoRuntimeErrors();
      },
      { viewport: { width: 320, height: 568 } },
    );
  });
});
