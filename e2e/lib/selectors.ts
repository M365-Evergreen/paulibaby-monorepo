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
  return getAside(page).locator('[role="tablist"], [role="radiogroup"]').first();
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
  return getMain(page).locator('button:not([type="submit"])');
}

export async function isSegmentActive(seg: Locator): Promise<boolean> {
  const [selected, checked, pressed] = await Promise.all([
    seg.getAttribute('aria-selected'),
    seg.getAttribute('aria-checked'),
    seg.getAttribute('aria-pressed'),
  ]);
  return selected === 'true' || checked === 'true' || pressed === 'true';
}
