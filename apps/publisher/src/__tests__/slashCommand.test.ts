import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPublisherExtensions } from '../editor/extensions';
import {
  SlashCommandPluginKey,
  createSlashCommandItems,
  filterSlashCommandItems,
} from '../editor/slashCommand';

describe('slashCommand unit & plugin guards', () => {
  let editor: Editor | null = null;

  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  function createHeadlessEditor(
    content = '<p></p>',
    callbacks: {
      onOpenLinkDialog?: () => void;
      onOpenImageDialog?: () => void;
    } = {},
  ): Editor {
    editor = new Editor({
      extensions: createPublisherExtensions(callbacks),
      content,
    });
    return editor;
  }

  it('provides all 13 block and insert commands with unique IDs', () => {
    const items = createSlashCommandItems();
    expect(items).toHaveLength(13);
    const ids = items.map((item) => item.id);
    expect(new Set(ids).size).toBe(13);
    expect(ids).toEqual([
      'paragraph',
      'heading-1',
      'heading-2',
      'heading-3',
      'bullet-list',
      'ordered-list',
      'task-list',
      'blockquote',
      'code-block',
      'table',
      'horizontal-rule',
      'image',
      'link',
    ]);
  });

  it('filters commands by title, keywords/aliases, and case-insensitive queries', () => {
    const items = createSlashCommandItems();

    expect(filterSlashCommandItems(items, '')).toHaveLength(13);
    expect(filterSlashCommandItems(items, '   ')).toHaveLength(13);

    const h2Matches = filterSlashCommandItems(items, 'H2');
    expect(h2Matches[0]?.id).toBe('heading-2');

    expect(filterSlashCommandItems(items, 'ul').map((i) => i.id)).toContain(
      'bullet-list',
    );
    expect(filterSlashCommandItems(items, 'ol').map((i) => i.id)).toContain(
      'ordered-list',
    );
    expect(filterSlashCommandItems(items, 'todo')[0]?.id).toBe('task-list');
    expect(filterSlashCommandItems(items, 'hr')[0]?.id).toBe(
      'horizontal-rule',
    );
    expect(filterSlashCommandItems(items, 'code')[0]?.id).toBe('code-block');
    expect(filterSlashCommandItems(items, 'img')[0]?.id).toBe('image');
    expect(filterSlashCommandItems(items, 'url')[0]?.id).toBe('link');
    expect(filterSlashCommandItems(items, 'table')[0]?.id).toBe('table');
    expect(filterSlashCommandItems(items, 'zzzz')).toEqual([]);
  });

  it('executes block commands and invokes link/image dialog callbacks after deleting range', () => {
    const onOpenLinkDialog = vi.fn();
    const onOpenImageDialog = vi.fn();
    const instance = createHeadlessEditor('<p>/h2</p>', {
      onOpenLinkDialog,
      onOpenImageDialog,
    });
    const items = createSlashCommandItems({
      onOpenLinkDialog,
      onOpenImageDialog,
    });

    const h2 = items.find((i) => i.id === 'heading-2')!;
    h2.command({ editor: instance, range: { from: 1, to: 4 } });
    expect(instance.getHTML()).toContain('<h2></h2>');

    instance.commands.setContent('<p>/link</p>');
    const linkItem = items.find((i) => i.id === 'link')!;
    linkItem.command({ editor: instance, range: { from: 1, to: 6 } });
    expect(instance.getText()).toBe('');
    expect(onOpenLinkDialog).toHaveBeenCalledTimes(1);

    instance.commands.setContent('<p>/image</p>');
    const imageItem = items.find((i) => i.id === 'image')!;
    imageItem.command({ editor: instance, range: { from: 1, to: 7 } });
    expect(instance.getText()).toBe('');
    expect(onOpenImageDialog).toHaveBeenCalledTimes(1);
  });

  it('activates on / in editable paragraphs and after spaces, but ignores URLs and mid-word slashes', () => {
    const instance = createHeadlessEditor('<p></p>');

    instance.commands.insertContent('/');
    expect(SlashCommandPluginKey.getState(instance.state)?.active).toBe(true);

    instance.commands.setContent('<p></p>');
    instance.commands.focus('end');
    instance.commands.insertContent('See /table');
    const spaceState = SlashCommandPluginKey.getState(instance.state);
    expect(spaceState?.active).toBe(true);
    expect(spaceState?.query).toBe('table');

    instance.commands.setContent('<p>https:</p>');
    instance.commands.focus('end');
    instance.commands.insertContent('//example.com');
    expect(SlashCommandPluginKey.getState(instance.state)?.active).toBe(false);

    instance.commands.setContent('<p>foo</p>');
    instance.commands.focus('end');
    instance.commands.insertContent('/bar');
    expect(SlashCommandPluginKey.getState(instance.state)?.active).toBe(false);
  });

  it('blocks slash commands in Preview mode, inside codeBlock, and inside inline code marks', () => {
    const instance = createHeadlessEditor('<p></p>');

    // Preview mode (!isEditable)
    instance.setEditable(false);
    instance.commands.insertContent('/');
    expect(SlashCommandPluginKey.getState(instance.state)?.active).toBe(false);

    // Re-enable edit mode -> inside codeBlock
    instance.setEditable(true);
    instance.commands.setContent('<p></p>');
    instance.commands.setCodeBlock();
    expect(instance.isActive('codeBlock')).toBe(true);
    instance.commands.insertContent('/h1');
    expect(SlashCommandPluginKey.getState(instance.state)?.active).toBe(false);

    // Inline code mark via storedMarks / active mark
    instance.commands.setContent('<p></p>');
    instance.commands.setCode();
    expect(instance.isActive('code')).toBe(true);
    instance.commands.insertContent('/h2');
    expect(SlashCommandPluginKey.getState(instance.state)?.active).toBe(false);
  });
});
