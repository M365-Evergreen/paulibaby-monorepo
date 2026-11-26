import { describe, expect, it } from 'vitest';
import {
  clearPublisherState,
  loadPublisherState,
  PUBLISHER_STORAGE_KEY,
  savePublisherState,
  type PersistedPublisherState,
} from '../editor/persistence';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('persistence helpers', () => {
  it('saves, loads, and clears valid publisher state', () => {
    const storage = createMemoryStorage();
    const state: PersistedPublisherState = {
      version: 1,
      title: 'My Article',
      viewMode: 'web',
      webViewport: 'tablet',
      updatedAt: '2026-11-26T00:00:00.000Z',
      doc: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Saved body' }],
          },
        ],
      },
    };

    expect(savePublisherState(state, storage)).toBe(true);
    expect(loadPublisherState(storage)).toEqual(state);

    clearPublisherState(storage);
    expect(loadPublisherState(storage)).toBeNull();
  });

  it('returns null safely on corrupt JSON or invalid state shape', () => {
    const storage = createMemoryStorage();
    storage.setItem(PUBLISHER_STORAGE_KEY, '{not-valid-json');
    expect(loadPublisherState(storage)).toBeNull();

    storage.setItem(
      PUBLISHER_STORAGE_KEY,
      JSON.stringify({ version: 2, title: 'Bad', viewMode: 'document', doc: { type: 'doc' } }),
    );
    expect(loadPublisherState(storage)).toBeNull();

    storage.setItem(
      PUBLISHER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        title: 'No doc',
        viewMode: 'document',
        updatedAt: 'now',
        doc: { type: 'paragraph' },
      }),
    );
    expect(loadPublisherState(storage)).toBeNull();
  });

  it('returns false without throwing when storage quota is exceeded', () => {
    const throwingStorage: Storage = {
      ...createMemoryStorage(),
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };

    const ok = savePublisherState(
      {
        version: 1,
        title: 'Large Doc',
        viewMode: 'document',
        updatedAt: '2026-11-26T00:00:00.000Z',
        doc: { type: 'doc', content: [{ type: 'paragraph' }] },
      },
      throwingStorage,
    );

    expect(ok).toBe(false);
  });
});
