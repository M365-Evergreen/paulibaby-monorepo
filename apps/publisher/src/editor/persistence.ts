import type { JSONContent } from '@tiptap/core';

export const PUBLISHER_STORAGE_KEY = 'paulibaby.publisher.document.v1';

export type PublisherViewMode = 'document' | 'web';
export type WebViewportPreset = 'desktop' | 'tablet' | 'mobile';

export interface PersistedPublisherState {
  version: 1;
  title: string;
  viewMode: PublisherViewMode;
  webViewport?: WebViewportPreset;
  updatedAt: string;
  doc: JSONContent;
}

function resolveStorage(storage?: Storage): Storage | null {
  if (storage) {
    return storage;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidViewMode(value: unknown): value is PublisherViewMode {
  return value === 'document' || value === 'web';
}

function isValidWebViewport(value: unknown): value is WebViewportPreset {
  return value === 'desktop' || value === 'tablet' || value === 'mobile';
}

function isValidDocContent(value: unknown): value is JSONContent {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return candidate.type === 'doc';
}

export function loadPublisherState(
  storage?: Storage,
): PersistedPublisherState | null {
  const target = resolveStorage(storage);
  if (!target) {
    return null;
  }

  try {
    const raw = target.getItem(PUBLISHER_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    if (
      record.version !== 1 ||
      typeof record.title !== 'string' ||
      !isValidViewMode(record.viewMode) ||
      typeof record.updatedAt !== 'string' ||
      !isValidDocContent(record.doc)
    ) {
      return null;
    }

    return {
      version: 1,
      title: record.title,
      viewMode: record.viewMode,
      webViewport: isValidWebViewport(record.webViewport)
        ? record.webViewport
        : 'desktop',
      updatedAt: record.updatedAt,
      doc: record.doc,
    };
  } catch {
    return null;
  }
}

export function savePublisherState(
  state: PersistedPublisherState,
  storage?: Storage,
): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }

  try {
    target.setItem(PUBLISHER_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearPublisherState(storage?: Storage): void {
  const target = resolveStorage(storage);
  if (!target) {
    return;
  }

  try {
    target.removeItem(PUBLISHER_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted environments
  }
}
