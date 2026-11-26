import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { REPO_ROOT } from './env.ts';

export const LOCAL_TIMEOUT_MS = 2500;
export const STREAM_TIMEOUT_MS = 8000;

type PlaywrightModule = typeof import('@playwright/test');

const requireFromPublisher = createRequire(
  path.resolve(REPO_ROOT, 'apps/publisher/package.json'),
);

const rawPw: PlaywrightModule = requireFromPublisher('@playwright/test') as PlaywrightModule;

export const pw: PlaywrightModule = {
  ...rawPw,
  expect: rawPw.expect.configure({ timeout: LOCAL_TIMEOUT_MS }),
};

export function resolveCachedChromiumExecutable(): string | undefined {
  try {
    const defaultPath = pw.chromium.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return defaultPath;
    }
  } catch {
    // Fallback to cached Playwright directories
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return undefined;

  const cacheRoot = path.join(localAppData, 'ms-playwright');
  if (!fs.existsSync(cacheRoot)) return undefined;

  const entries = fs.readdirSync(cacheRoot).sort().reverse();
  for (const entry of entries) {
    if (entry.startsWith('chromium_headless_shell-')) {
      const candidate = path.join(
        cacheRoot,
        entry,
        'chrome-headless-shell-win64',
        'chrome-headless-shell.exe',
      );
      if (fs.existsSync(candidate)) return candidate;
    }
    if (entry.startsWith('chromium-')) {
      const candidate = path.join(cacheRoot, entry, 'chrome-win64', 'chrome.exe');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

export async function launchBrowser(): Promise<Browser> {
  const executablePath = resolveCachedChromiumExecutable();
  if (!executablePath) {
    throw new Error(
      'No cached Chromium binary found via playwright.chromium.executablePath() or %LOCALAPPDATA%\\ms-playwright',
    );
  }
  return await pw.chromium.launch({
    headless: true,
    executablePath,
  });
}

export interface PageSession {
  context: BrowserContext;
  page: Page;
  consoleErrors: string[];
  pageErrors: string[];
  outboundExternalUrls: string[];
  assertNoRuntimeErrors: () => void;
}

export interface IsolatedPageOptions {
  viewport?: { width: number; height: number };
  blockExternalNetwork?: boolean;
  ignoreHttpConsoleErrors?: boolean;
}

export async function withIsolatedPage<T>(
  browser: Browser,
  fn: (session: PageSession) => Promise<T>,
  options: IsolatedPageOptions = {},
): Promise<T> {
  const context = await browser.newContext({
    viewport: options.viewport ?? { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(LOCAL_TIMEOUT_MS);
  page.setDefaultNavigationTimeout(STREAM_TIMEOUT_MS);

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const outboundExternalUrls: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (
        options.ignoreHttpConsoleErrors &&
        /Failed to load resource: the server responded with a status of (401|403|503)/i.test(text)
      ) {
        return;
      }
      consoleErrors.push(text);
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err instanceof Error ? err.message : String(err));
  });

  if (options.blockExternalNetwork) {
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (
        url.startsWith('http://127.0.0.1:') ||
        url.startsWith('http://localhost:') ||
        url.startsWith('data:') ||
        url.startsWith('blob:')
      ) {
        await route.continue();
        return;
      }
      outboundExternalUrls.push(url);
      await route.abort('blockedbyclient');
    });
  }

  const session: PageSession = {
    context,
    page,
    consoleErrors,
    pageErrors,
    outboundExternalUrls,
    assertNoRuntimeErrors() {
      if (pageErrors.length > 0) {
        throw new Error(`Uncaught pageerror(s): ${pageErrors.join(' | ')}`);
      }
      if (consoleErrors.length > 0) {
        throw new Error(`Console error(s): ${consoleErrors.join(' | ')}`);
      }
    },
  };

  try {
    return await fn(session);
  } finally {
    await context.close();
  }
}
