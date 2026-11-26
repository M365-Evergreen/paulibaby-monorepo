import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { isValidImageSource, normalizeLinkUrl } from '../components/LinkImageDialog';
import { PublisherApp } from '../components/PublisherApp';

function setupUser() {
  return userEvent.setup({ delay: null });
}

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

describe('PublisherApp integration', () => {
  it('renders authoring toolbar, editor surface, and status bar', () => {
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    expect(screen.getByRole('toolbar', { name: 'Formatting toolbar' })).toBeInTheDocument();
    expect(screen.getByLabelText('Document title')).toHaveValue(
      'Editorial Publishing Guide',
    );
    expect(screen.getByTestId('publisher-canvas')).toHaveAttribute(
      'data-view-mode',
      'document',
    );
    expect(document.querySelector('.tiptap')).toBeInTheDocument();
    expect(screen.getByText(/words$/)).toBeInTheDocument();
  });

  it('applies blocks, formatting, links, images, and contextual table controls', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    await user.click(screen.getByRole('button', { name: 'New blank document' }));
    expect(screen.getByLabelText('Document title')).toHaveValue('Untitled Document');

    await user.selectOptions(screen.getByLabelText('Block type'), 'h2');
    expect(document.querySelector('.tiptap h2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Bold' }));
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Task list' }));
    expect(
      document.querySelector('.tiptap ul[data-type="taskList"]'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Code block' }));
    expect(screen.getByLabelText('Code language')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Insert table' }));
    expect(screen.getByRole('toolbar', { name: 'Table controls' })).toBeInTheDocument();
    expect(document.querySelectorAll('.tiptap table tr')).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: /Row After/i }));
    expect(document.querySelectorAll('.tiptap table tr')).toHaveLength(4);

    await user.click(screen.getByRole('button', { name: /Delete Table/i }));
    expect(document.querySelector('.tiptap table')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Link' }));
    await user.type(screen.getByLabelText('URL'), 'https://tiptap.dev');
    await user.type(screen.getByLabelText('Link Text (optional)'), 'Tiptap Docs');
    await user.click(screen.getByRole('button', { name: 'Apply Link' }));
    expect(
      document.querySelector('.tiptap a[href="https://tiptap.dev"]'),
    ).toHaveTextContent('Tiptap Docs');

    await user.click(screen.getByRole('button', { name: 'Insert image' }));
    await user.type(
      screen.getByLabelText('Image URL or Data URL'),
      'https://example.com/banner.png',
    );
    await user.type(screen.getByLabelText('Alt Text'), 'Banner');
    await user.click(screen.getByRole('button', { name: 'Insert Image' }));
    const img = document.querySelector('.tiptap img');
    expect(img).toHaveAttribute('src', 'https://example.com/banner.png');
    expect(img).toHaveAttribute('alt', 'Banner');
  });

  it('switches between Document and Web modes and Edit/Preview without losing content', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    const canvas = screen.getByTestId('publisher-canvas');
    const tiptapEl = document.querySelector('.tiptap');
    const initialText = tiptapEl?.textContent;

    await user.click(screen.getByRole('button', { name: 'Web' }));
    expect(canvas).toHaveAttribute('data-view-mode', 'web');
    expect(document.querySelector('.tiptap')?.textContent).toBe(initialText);

    await user.click(screen.getByRole('button', { name: 'Mobile viewport' }));
    expect(canvas).toHaveAttribute('data-web-viewport', 'mobile');
    expect(document.querySelector('.tiptap')?.textContent).toBe(initialText);

    await user.click(screen.getByRole('button', { name: 'Preview' }));
    expect(canvas).toHaveAttribute('data-preview-mode', 'preview');
    expect(document.querySelector('.tiptap')).toHaveAttribute(
      'contenteditable',
      'false',
    );
  });

  it('restores persisted title, view mode, and content across remounts', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();

    const firstRender = render(
      <PublisherApp storage={storage} saveDebounceMs={0} />,
    );

    const titleInput = screen.getByLabelText('Document title');
    fireEvent.change(titleInput, { target: { value: 'Persisted Draft' } });
    await user.click(screen.getByRole('button', { name: 'Web' }));
    await user.click(screen.getByRole('button', { name: 'Insert table' }));

    firstRender.unmount();

    render(<PublisherApp storage={storage} saveDebounceMs={0} />);
    expect(screen.getByLabelText('Document title')).toHaveValue('Persisted Draft');
    expect(screen.getByTestId('publisher-canvas')).toHaveAttribute(
      'data-view-mode',
      'web',
    );
    expect(document.querySelector('.tiptap table')).toBeInTheDocument();
  });

  it('exports live HTML, Markdown, and JSON in the export dialog', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    await user.click(screen.getByRole('button', { name: 'Export' }));
    const output = screen.getByLabelText('Export output') as HTMLTextAreaElement;
    expect(output.value).toContain('<h1>Document &amp; Web Authoring Studio</h1>');

    await user.click(screen.getByRole('tab', { name: 'Markdown' }));
    await waitFor(() => {
      const mdValue = (
        screen.getByLabelText('Export output') as HTMLTextAreaElement
      ).value;
      expect(mdValue).toContain('# Document &amp; Web Authoring Studio');
      expect(mdValue).toContain('## Pre-Publish Checklist');
      expect(mdValue).toContain('- [x] Structure sections with clear headings');
    });

    await user.click(screen.getByRole('tab', { name: 'JSON' }));
    const parsed = JSON.parse(
      (screen.getByLabelText('Export output') as HTMLTextAreaElement).value,
    ) as { type: string };
    expect(parsed.type).toBe('doc');
  });

  it('validates link URLs against control chars and HTML entity obfuscation', async () => {
    expect(normalizeLinkUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeLinkUrl('java\tscript:alert(1)')).toBeNull();
    expect(normalizeLinkUrl('java script:alert(1)')).toBeNull();
    expect(normalizeLinkUrl('&#106;avascript:alert(1)')).toBeNull();
    expect(normalizeLinkUrl('&#x6a;avascript:alert(1)')).toBeNull();
    expect(normalizeLinkUrl('javascript&colon;alert(1)')).toBeNull();
    expect(normalizeLinkUrl('example.org/guide')).toBe(
      'https://example.org/guide',
    );
    expect(normalizeLinkUrl('https://tiptap.dev/docs')).toBe(
      'https://tiptap.dev/docs',
    );
    expect(normalizeLinkUrl('http://localhost:3000/preview')).toBe(
      'http://localhost:3000/preview',
    );
    expect(normalizeLinkUrl('mailto:team@example.org')).toBe(
      'mailto:team@example.org',
    );
    expect(normalizeLinkUrl('/docs/getting-started')).toBe(
      '/docs/getting-started',
    );
    expect(normalizeLinkUrl('#section')).toBe('#section');
    expect(normalizeLinkUrl('/\\evil.com')).toBeNull();
    expect(normalizeLinkUrl('/docs\\path')).toBeNull();
    expect(normalizeLinkUrl('\\\\evil.com')).toBeNull();
    expect(normalizeLinkUrl('\\evil.com')).toBeNull();
    expect(normalizeLinkUrl('https://\\evil.com')).toBeNull();
    expect(normalizeLinkUrl('https://evil.com\\foo')).toBeNull();
    expect(isValidImageSource('/\\evil.com')).toBe(false);
    expect(isValidImageSource('\\\\evil.com')).toBe(false);
    expect(isValidImageSource('\\evil.com')).toBe(false);
    expect(isValidImageSource('https://\\evil.com')).toBe(false);
    expect(isValidImageSource('https://evil.com\\foo.png')).toBe(false);
    expect(isValidImageSource('/docs/banner.png')).toBe(true);
    expect(
      isValidImageSource(
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      ),
    ).toBe(true);

    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    await user.click(screen.getByRole('button', { name: 'Link' }));
    const urlInput = screen.getByLabelText('URL');
    await user.type(urlInput, '&#106;avascript:alert(1)');
    await user.click(screen.getByRole('button', { name: 'Apply Link' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a valid http(s), mailto, or relative URL.',
    );
    expect(document.querySelector('.tiptap a')).not.toBeInTheDocument();

    await user.clear(urlInput);
    await user.type(urlInput, 'example.org/guide');
    await user.type(screen.getByLabelText('Link Text (optional)'), 'Guide');
    await user.click(screen.getByRole('button', { name: 'Apply Link' }));

    expect(
      document.querySelector('.tiptap a[href="https://example.org/guide"]'),
    ).toHaveTextContent('Guide');
  });

  it('disables Delete Row and Delete Col on a 1x1 table while enabling them on 2x2+', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    await user.click(screen.getByRole('button', { name: 'New blank document' }));
    await user.click(screen.getByRole('button', { name: 'Insert table' }));

    const tableToolbar = screen.getByRole('toolbar', { name: 'Table controls' });
    const deleteRowBtn = screen.getByRole('button', { name: 'Delete Row' });
    const deleteColBtn = screen.getByRole('button', { name: 'Delete Col' });
    const deleteTableBtn = screen.getByRole('button', { name: 'Delete Table' });

    expect(tableToolbar).toBeInTheDocument();
    expect(document.querySelectorAll('.tiptap table tr')).toHaveLength(3);
    expect(deleteRowBtn).toBeEnabled();
    expect(deleteColBtn).toBeEnabled();

    // 3x3 -> 2x2: Delete Row and Delete Col remain enabled
    await user.click(deleteRowBtn);
    await user.click(deleteColBtn);
    expect(document.querySelectorAll('.tiptap table tr')).toHaveLength(2);
    expect(
      document.querySelectorAll('.tiptap table tr:first-child > *'),
    ).toHaveLength(2);
    expect(deleteRowBtn).toBeEnabled();
    expect(deleteColBtn).toBeEnabled();

    // 2x2 -> 1x1: Delete Row and Delete Col become disabled while Delete Table remains enabled
    await user.click(deleteRowBtn);
    await user.click(deleteColBtn);
    expect(document.querySelectorAll('.tiptap table tr')).toHaveLength(1);
    expect(
      document.querySelectorAll('.tiptap table tr:first-child > *'),
    ).toHaveLength(1);
    expect(deleteRowBtn).toBeDisabled();
    expect(deleteColBtn).toBeDisabled();
    expect(deleteTableBtn).toBeEnabled();
  });

  it('cancels pending debounced writes and writes once on New blank and Sample reset', () => {
    vi.useFakeTimers();
    try {
      const storage = createMemoryStorage();
      const setItemSpy = vi.spyOn(storage, 'setItem');
      render(<PublisherApp storage={storage} saveDebounceMs={200} />);

      setItemSpy.mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'New blank document' }));
      expect(setItemSpy).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(setItemSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Saved locally')).toBeInTheDocument();

      setItemSpy.mockClear();
      fireEvent.click(screen.getByRole('button', { name: 'Reset sample document' }));
      expect(setItemSpy).toHaveBeenCalledTimes(1);

      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(setItemSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Saved locally')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens slash command menu on /, hides FloatingMenu, filters /h2, supports Arrow/Tab/Escape, and respects Preview mode', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    await user.click(screen.getByRole('button', { name: 'New blank document' }));
    const tiptap = document.querySelector('.tiptap') as HTMLElement;
    await user.click(tiptap);

    // Typing / opens slash menu and hides FloatingMenu
    await user.keyboard('/');
    const listbox = await screen.findByRole('listbox', { name: 'Slash commands' });
    expect(listbox).toBeInTheDocument();
    expect(within(listbox).getAllByRole('option')).toHaveLength(13);
    expect(
      screen.queryByRole('button', { name: 'Quick bullet list' }),
    ).not.toBeInTheDocument();

    // Unmatched query renders empty state
    await user.keyboard('zzzz');
    await waitFor(() => {
      expect(screen.getByText('No matching commands')).toBeInTheDocument();
    });

    // Backspace back to / restores items, then /h2 + Enter creates <h2>
    await user.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}h2');
    await waitFor(() => {
      expect(screen.getByTestId('slash-command-item-heading-2')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
    await user.keyboard('{Enter}');
    await waitFor(() => {
      expect(
        screen.queryByRole('listbox', { name: 'Slash commands' }),
      ).not.toBeInTheDocument();
    });
    expect(document.querySelector('.tiptap h2')).toBeInTheDocument();

    // New paragraph -> ArrowDown / ArrowUp / Tab navigation (Paragraph -> Heading 1)
    await user.keyboard('{Enter}/');
    await screen.findByRole('listbox', { name: 'Slash commands' });
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    await waitFor(() => {
      expect(screen.getByTestId('slash-command-item-heading-1')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
    await user.keyboard('{Tab}');
    await waitFor(() => {
      expect(
        screen.queryByRole('listbox', { name: 'Slash commands' }),
      ).not.toBeInTheDocument();
    });
    expect(document.querySelector('.tiptap h1')).toBeInTheDocument();

    // Escape dismisses slash menu and leaves / intact
    await user.keyboard('{Enter}/');
    await screen.findByRole('listbox', { name: 'Slash commands' });
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(
        screen.queryByRole('listbox', { name: 'Slash commands' }),
      ).not.toBeInTheDocument();
    });
    expect(tiptap.textContent).toContain('/');

    // Preview mode closes active slash menu and blocks /
    await user.keyboard('{Enter}/');
    await screen.findByRole('listbox', { name: 'Slash commands' });
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    await waitFor(() => {
      expect(
        screen.queryByRole('listbox', { name: 'Slash commands' }),
      ).not.toBeInTheDocument();
    });
    await user.keyboard('/');
    expect(
      screen.queryByRole('listbox', { name: 'Slash commands' }),
    ).not.toBeInTheDocument();
  });

  it('opens Link and Image dialogs via /link and /image slash commands and inserts content', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    await user.click(screen.getByRole('button', { name: 'New blank document' }));
    const tiptap = document.querySelector('.tiptap') as HTMLElement;
    await user.click(tiptap);

    await user.keyboard('/link');
    await waitFor(() => {
      expect(screen.getByTestId('slash-command-item-link')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
    await user.keyboard('{Enter}');

    const linkDialog = await screen.findByRole('dialog');
    expect(linkDialog).toHaveTextContent('Insert / Edit Link');
    await user.type(screen.getByLabelText('URL'), 'https://tiptap.dev');
    await user.type(screen.getByLabelText('Link Text (optional)'), 'Slash Link');
    await user.click(screen.getByRole('button', { name: 'Apply Link' }));
    expect(
      document.querySelector('.tiptap a[href="https://tiptap.dev"]'),
    ).toHaveTextContent('Slash Link');

    await user.click(tiptap);
    await user.keyboard('{Enter}/image');
    await waitFor(() => {
      expect(screen.getByTestId('slash-command-item-image')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
    await user.keyboard('{Enter}');

    const imageDialog = await screen.findByRole('dialog');
    expect(imageDialog).toHaveTextContent('Insert Image');
    await user.type(
      screen.getByLabelText('Image URL or Data URL'),
      'https://example.com/slash.png',
    );
    await user.type(screen.getByLabelText('Alt Text'), 'Slash Image');
    await user.click(screen.getByRole('button', { name: 'Insert Image' }));
    const img = document.querySelector('.tiptap img');
    expect(img).toHaveAttribute('src', 'https://example.com/slash.png');
    expect(img).toHaveAttribute('alt', 'Slash Image');
  });

  it('dismisses active slash command menu when opening dialogs via Ctrl+K or buttons and restores editor focus on close', async () => {
    const user = setupUser();
    const storage = createMemoryStorage();
    render(<PublisherApp storage={storage} saveDebounceMs={0} />);

    await user.click(screen.getByRole('button', { name: 'New blank document' }));
    const tiptap = document.querySelector('.tiptap') as HTMLElement;
    await user.click(tiptap);

    // Open slash menu, then press Ctrl+K -> slash menu unmounts and Link dialog opens
    await user.keyboard('/');
    await screen.findByRole('listbox', { name: 'Slash commands' });
    await user.keyboard('{Control>}k{/Control}');

    await waitFor(() => {
      expect(
        screen.queryByRole('listbox', { name: 'Slash commands' }),
      ).not.toBeInTheDocument();
    });
    const linkDialog = await screen.findByRole('dialog');
    expect(linkDialog).toHaveTextContent('Insert / Edit Link');

    // Escape closes dialog without reopening slash menu and restores focus to editor
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      screen.queryByRole('listbox', { name: 'Slash commands' }),
    ).not.toBeInTheDocument();
    expect(tiptap).toHaveFocus();

    // Open slash menu, click Insert image toolbar button -> slash menu unmounts
    await user.keyboard(' /');
    await screen.findByRole('listbox', { name: 'Slash commands' });
    await user.click(screen.getByRole('button', { name: 'Insert image' }));
    await waitFor(() => {
      expect(
        screen.queryByRole('listbox', { name: 'Slash commands' }),
      ).not.toBeInTheDocument();
    });
    expect(await screen.findByRole('dialog')).toHaveTextContent('Insert Image');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(tiptap).toHaveFocus();

    // Open slash menu, click Export button -> slash menu unmounts
    await user.keyboard(' /');
    await screen.findByRole('listbox', { name: 'Slash commands' });
    await user.click(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => {
      expect(
        screen.queryByRole('listbox', { name: 'Slash commands' }),
      ).not.toBeInTheDocument();
    });
    expect(await screen.findByRole('dialog')).toHaveTextContent('Export Content');

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(tiptap).toHaveFocus();
  });
});
