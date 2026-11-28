import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import type { Page } from '@playwright/test';
import { REPO_ROOT } from './env.ts';

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function parseCssColor(css: string): RgbaColor | null {
  const match =
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i.exec(
      css,
    );
  if (!match) return null;
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] !== undefined ? Number(match[4]) : 1,
  };
}

export function normalizeCssColor(css: string): string {
  const trimmed = css.trim().toLowerCase();
  if (!trimmed) return '';

  const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(trimmed);
  if (hex3) {
    return `#${hex3[1]}${hex3[1]}${hex3[2]}${hex3[2]}${hex3[3]}${hex3[3]}`;
  }

  const hex6 = /^#[0-9a-f]{6}$/.exec(trimmed);
  if (hex6) {
    return trimmed;
  }

  const hex4 = /^#([0-9a-f])([0-9a-f])([0-9a-f])f$/.exec(trimmed);
  if (hex4) {
    return `#${hex4[1]}${hex4[1]}${hex4[2]}${hex4[2]}${hex4[3]}${hex4[3]}`;
  }

  const hex8 = /^#([0-9a-f]{6})ff$/.exec(trimmed);
  if (hex8) {
    return `#${hex8[1]}`;
  }

  const rgb = parseCssColor(trimmed);
  if (rgb && rgb.a >= 0.999) {
    const toHex = (n: number) =>
      Math.max(0, Math.min(255, Math.round(n)))
        .toString(16)
        .padStart(2, '0');
    return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
  }

  return trimmed;
}

export function relativeLuminance(color: RgbaColor): number {
  const normalize = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * normalize(color.r) +
    0.7152 * normalize(color.g) +
    0.0722 * normalize(color.b)
  );
}

export function contrastRatio(fg: RgbaColor, bg: RgbaColor): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function tryResolveAxeCore(): string | null {
  for (const pkgRel of ['apps/agent/package.json', 'apps/publisher/package.json', 'package.json']) {
    try {
      const req = createRequire(path.resolve(REPO_ROOT, pkgRel));
      const axePath = req.resolve('axe-core/axe.min.js');
      if (fs.existsSync(axePath)) return axePath;
    } catch {
      // Optional dependency not present
    }
  }
  return null;
}

export interface A11yAuditResult {
  ariaSnapshot: string;
  axeExecuted: boolean;
  axeViolations: Array<{ id: string; impact: string; description: string; nodes: number }>;
  missingAccessibleNames: string[];
  invalidAriaAttributes: string[];
  landmarkIssues: string[];
  contrastIssues: string[];
  horizontalOverflowPx: number;
}

export async function runA11yAudit(
  page: Page,
  options: { requireMainAndAside?: boolean; minContrastRatio?: number } = {},
): Promise<A11yAuditResult> {
  const requireMainAndAside = options.requireMainAndAside ?? true;
  const minRatio = options.minContrastRatio ?? 4.5;

  const ariaSnapshot = await page.locator('body').ariaSnapshot();

  const domAudit = await page.evaluate(
    ({ requireMainAndAside: checkLandmarks, minRatio: ratioThreshold }) => {
      const missingAccessibleNames: string[] = [];
      const invalidAriaAttributes: string[] = [];
      const landmarkIssues: string[] = [];
      const contrastIssues: string[] = [];

      const isVisible = (el: Element): boolean => {
        const style = window.getComputedStyle(el);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          Number(style.opacity) === 0
        ) {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };

      const getLabelText = (el: Element): string => {
        const ariaLabel = el.getAttribute('aria-label')?.trim();
        if (ariaLabel) return ariaLabel;
        const labelledBy = el.getAttribute('aria-labelledby');
        if (labelledBy) {
          const text = labelledBy
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
            .join(' ')
            .trim();
          if (text) return text;
        }
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
          if (el.id) {
            const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
            if (lbl?.textContent?.trim()) return lbl.textContent.trim();
          }
          const parentLabel = el.closest('label');
          if (parentLabel?.textContent?.trim()) return parentLabel.textContent.trim();
          const placeholder = el.getAttribute('placeholder')?.trim();
          if (placeholder) return placeholder;
        }
        const title = el.getAttribute('title')?.trim();
        if (title) return title;
        return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
      };

      if (checkLandmarks) {
        const aside = document.querySelector('aside, [role="complementary"]');
        if (!aside) landmarkIssues.push('Missing <aside> or [role="complementary"] landmark');
        const main = document.querySelector('main, [role="main"]');
        if (!main) landmarkIssues.push('Missing <main> or [role="main"] landmark');
        const navs = Array.from(document.querySelectorAll('nav, [role="navigation"]'));
        if (navs.length === 0) {
          landmarkIssues.push('Missing <nav> landmark');
        } else {
          for (const nav of navs) {
            const navLabel =
              nav.getAttribute('aria-label')?.trim() ||
              nav.getAttribute('aria-labelledby')?.trim();
            if (!navLabel) {
              landmarkIssues.push('Navigation landmark missing aria-label or aria-labelledby');
            }
          }
        }
        const h1s = Array.from(document.querySelectorAll('h1')).filter(isVisible);
        if (h1s.length === 0) {
          landmarkIssues.push('Missing visible <h1> heading');
        }
      }

      const interactiveSelector =
        'button, a[href], input, textarea, select, [role="button"], [role="tab"], [role="radio"], [role="treeitem"]';
      const controls = Array.from(document.querySelectorAll(interactiveSelector));
      for (const ctrl of controls) {
        if (!isVisible(ctrl)) continue;
        const name = getLabelText(ctrl);
        if (!name) {
          missingAccessibleNames.push(
            `${ctrl.tagName.toLowerCase()}${ctrl.getAttribute('role') ? `[role=${ctrl.getAttribute('role')}]` : ''}`,
          );
        }
        const expanded = ctrl.getAttribute('aria-expanded');
        if (expanded !== null && expanded !== 'true' && expanded !== 'false') {
          invalidAriaAttributes.push(
            `${ctrl.tagName.toLowerCase()} has invalid aria-expanded="${expanded}"`,
          );
        }
      }

      const parseRgb = (css: string) => {
        const m = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i.exec(css);
        if (!m) return null;
        return {
          r: Number(m[1]),
          g: Number(m[2]),
          b: Number(m[3]),
          a: m[4] !== undefined ? Number(m[4]) : 1,
        };
      };

      const lum = (c: { r: number; g: number; b: number }) => {
        const n = (v: number) => {
          const x = v / 255;
          return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * n(c.r) + 0.7152 * n(c.g) + 0.0722 * n(c.b);
      };

      const getEffectiveBg = (el: Element): { r: number; g: number; b: number; a: number } => {
        let cur: Element | null = el;
        while (cur) {
          const bg = parseRgb(window.getComputedStyle(cur).backgroundColor);
          if (bg && bg.a > 0.05) return bg;
          cur = cur.parentElement;
        }
        return { r: 255, g: 255, b: 255, a: 1 };
      };

      const textHolders = Array.from(
        document.querySelectorAll('h1, h2, h3, p, button, a, label, span, li'),
      );
      for (const el of textHolders) {
        if (!isVisible(el)) continue;
        const directText = Array.from(el.childNodes)
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent?.trim() ?? '')
          .join('')
          .trim();
        if (!directText) continue;
        const style = window.getComputedStyle(el);
        const fg = parseRgb(style.color);
        if (!fg || fg.a < 0.05) continue;
        const bg = getEffectiveBg(el);
        const l1 = lum(fg);
        const l2 = lum(bg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const fontSize = parseFloat(style.fontSize) || 16;
        const fontWeight = parseInt(style.fontWeight, 10) || 400;
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
        const required = isLarge ? 3.0 : ratioThreshold;
        if (ratio < required) {
          contrastIssues.push(
            `"${directText.slice(0, 30)}" contrast=${ratio.toFixed(2)} < ${required} (fg=${style.color} bg=rgb(${bg.r},${bg.g},${bg.b}))`,
          );
        }
      }

      const horizontalOverflowPx =
        document.documentElement.scrollWidth - window.innerWidth;

      return {
        missingAccessibleNames,
        invalidAriaAttributes,
        landmarkIssues,
        contrastIssues,
        horizontalOverflowPx,
      };
    },
    { requireMainAndAside, minRatio },
  );

  let axeExecuted = false;
  const axeViolations: Array<{
    id: string;
    impact: string;
    description: string;
    nodes: number;
  }> = [];

  const axePath = tryResolveAxeCore();
  if (axePath) {
    const axeSource = fs.readFileSync(axePath, 'utf8');
    await page.addScriptTag({ content: axeSource });
    const rawResult = await page.evaluate(async () => {
      const w = window as unknown as {
        axe?: {
          run: () => Promise<{
            violations: Array<{
              id: string;
              impact?: string;
              description: string;
              nodes: unknown[];
            }>;
          }>;
        };
      };
      if (!w.axe) return null;
      return await w.axe.run();
    });
    if (rawResult) {
      axeExecuted = true;
      for (const v of rawResult.violations) {
        if (v.impact === 'critical' || v.impact === 'serious') {
          axeViolations.push({
            id: v.id,
            impact: v.impact,
            description: v.description,
            nodes: v.nodes.length,
          });
        }
      }
    }
  }

  return {
    ariaSnapshot,
    axeExecuted,
    axeViolations,
    ...domAudit,
  };
}

export async function verifyKeyboardFocusVisible(
  page: Page,
  steps = 8,
): Promise<{
  visitedCount: number;
  missingFocusRing: string[];
}> {
  const missingFocusRing: string[] = [];
  let visitedCount = 0;

  for (let i = 0; i < steps; i += 1) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) {
        return null;
      }
      const style = window.getComputedStyle(el);
      const hasOutline =
        style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      const hasBoxShadow = style.boxShadow !== 'none' && style.boxShadow !== '';
      const label =
        el.getAttribute('aria-label') ||
        (el.textContent ?? '').trim().slice(0, 30) ||
        el.tagName.toLowerCase();
      return {
        label,
        tag: el.tagName.toLowerCase(),
        hasVisibleFocus: hasOutline || hasBoxShadow,
      };
    });
    if (!info) continue;
    visitedCount += 1;
    if (!info.hasVisibleFocus) {
      missingFocusRing.push(`${info.tag}("${info.label}")`);
    }
  }

  return { visitedCount, missingFocusRing };
}
