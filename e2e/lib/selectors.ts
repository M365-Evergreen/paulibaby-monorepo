import type { Locator, Page } from '@playwright/test';

export function getAside(page: Page): Locator {
  return page.locator('aside').first();
}

export function getMain(page: Page): Locator {
  return page.locator('main').first();
}

export function getCollapseToggle(page: Page): Locator {
  return getAside(page).locator('button[aria-expanded]').first();
}

export function getModeContainer(page: Page): Locator {
  return getAside(page)
    .locator(
      '[role="tablist"], [role="radiogroup"], [role="group"]:has(button[aria-pressed]), :is(div, section):has(> button[aria-pressed] ~ button[aria-pressed])',
    )
    .first();
}

export function getModeSegments(page: Page): Locator {
  return getModeContainer(page).locator('[role="tab"], [role="radio"], button');
}

export function getNewButton(page: Page): Locator {
  return getAside(page).getByRole('button', { name: /new/i }).first();
}

export function getPrimaryNav(page: Page): Locator {
  return getAside(page).locator('nav').first();
}

export function getNavItems(page: Page): Locator {
  return getPrimaryNav(page).locator('[role="treeitem"] > div a, [role="treeitem"] a, a');
}

export function getFooter(page: Page): Locator {
  return getAside(page).locator('footer').first();
}

export function getSettingsButton(page: Page): Locator {
  return getAside(page).getByRole('button', { name: /settings/i }).first();
}

export function getComposerInput(page: Page): Locator {
  return getMain(page).locator('textarea, [role="textbox"]').first();
}

export function getSendButton(page: Page): Locator {
  return getMain(page).getByRole('button', { name: /send/i }).first();
}

export function getStopButton(page: Page): Locator {
  return getMain(page).getByRole('button', { name: /stop|cancel/i }).first();
}

export function getMessageLog(page: Page): Locator {
  return getMain(page)
    .locator('[role="log"], [aria-live="polite"], [aria-live="assertive"]')
    .first();
}

export function getStarterButtons(page: Page): Locator {
  return getMain(page)
    .locator(
      'button:not(form button):not([type="submit"]):not([aria-label*="sidebar" i]):not([aria-label*="menu" i]):not([aria-label*="stop" i]):not([aria-label*="send" i]):not([aria-label*="clear" i])',
    )
    .filter({
      hasNotText:
        /^\s*(send|stop|cancel|clear(\s+chat)?|menu|toggle\s+sidebar|open\s+sidebar|close\s+sidebar)\s*$/i,
    });
}

export function getSectionInteractiveItems(heading: Locator): Locator {
  return heading
    .locator(
      'xpath=following-sibling::*[1]/descendant-or-self::button | following-sibling::*[1]/descendant-or-self::a | parent::*[not(self::section) and not(self::aside) and count(.//button | .//a) = 0]/following-sibling::*[1]/descendant-or-self::button | parent::*[not(self::section) and not(self::aside) and count(.//button | .//a) = 0]/following-sibling::*[1]/descendant-or-self::a | ancestor::section[1]//button[not(@aria-expanded)] | ancestor::section[1]//a | ancestor::div[1][count(.//h1 | .//h2 | .//h3 | .//h4 | .//h5 | .//h6) <= 1 and count(.//ul) <= 1 and count(./div) <= 1]//button[not(@aria-expanded)] | ancestor::div[1][count(.//h1 | .//h2 | .//h3 | .//h4 | .//h5 | .//h6) <= 1 and count(.//ul) <= 1 and count(./div) <= 1]//a',
    )
    .filter({
      hasNotText: /^\s*(pinned|projects|recent)\s*$/i,
    });
}

export async function isNavItemActive(item: Locator): Promise<boolean> {
  const ariaCurrent = await item.getAttribute('aria-current', { timeout: 250 }).catch(() => null);
  if (ariaCurrent === 'page') return true;
  const treeItem = item.locator('xpath=ancestor-or-self::*[@role="treeitem"][1]');
  if ((await treeItem.count()) === 0) return false;
  const treeItemSelected = await treeItem
    .getAttribute('aria-selected', { timeout: 250 })
    .catch(() => null);
  return treeItemSelected === 'true';
}

export async function isSegmentActive(seg: Locator): Promise<boolean> {
  const [selected, checked, pressed] = await Promise.all([
    seg.getAttribute('aria-selected'),
    seg.getAttribute('aria-checked'),
    seg.getAttribute('aria-pressed'),
  ]);
  return selected === 'true' || checked === 'true' || pressed === 'true';
}
