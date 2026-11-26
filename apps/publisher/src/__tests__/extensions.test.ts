import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { createPublisherExtensions } from '../editor/extensions';

describe('createPublisherExtensions', () => {
  let editor: Editor | null = null;

  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  function createHeadlessEditor(content = '<p>Hello world</p>'): Editor {
    editor = new Editor({
      extensions: createPublisherExtensions(),
      content,
    });
    return editor;
  }

  it('registers unique extension names without duplicates', () => {
    const instance = createHeadlessEditor();
    const names = instance.extensionManager.extensions.map((ext) => ext.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain('codeBlock');
    expect(names).toContain('taskList');
    expect(names).toContain('taskItem');
    expect(names).toContain('table');
    expect(names).toContain('image');
    expect(names).toContain('markdown');
    expect(names).toContain('slashCommand');
  });

  it('applies headings, paragraphs, hard break, and horizontal rule', () => {
    const instance = createHeadlessEditor('<p>Section Title</p>');

    instance.chain().focus().setHeading({ level: 2 }).run();
    expect(instance.getHTML()).toContain('<h2>Section Title</h2>');

    instance.chain().focus().setParagraph().run();
    expect(instance.getHTML()).toContain('<p>Section Title</p>');

    instance.chain().focus().setHardBreak().run();
    expect(instance.getHTML()).toContain('<br>');

    instance.chain().focus().setHorizontalRule().run();
    expect(instance.getHTML()).toContain('<hr>');
  });

  it('applies all inline formatting marks and text alignment', () => {
    const instance = createHeadlessEditor('<p>Formatted text</p>');
    instance.commands.selectAll();

    instance.chain().toggleBold().toggleItalic().toggleUnderline().toggleStrike().run();
    const html = instance.getHTML();
    expect(html).toContain('<strong>');
    expect(html).toContain('<em>');
    expect(html).toContain('<u>');
    expect(html).toContain('<s>');

    instance.chain().toggleHighlight().run();
    expect(instance.getHTML()).toContain('<mark>');

    instance.chain().toggleCode().run();
    expect(instance.getHTML()).toContain('<code>');

    instance.chain().setTextAlign('center').run();
    expect(instance.getHTML()).toContain('text-align: center');
  });

  it('creates bullet, ordered, and task lists plus blockquotes', () => {
    const instance = createHeadlessEditor('<p>List item</p>');

    instance.chain().toggleBulletList().run();
    expect(instance.getHTML()).toContain('<ul>');

    instance.chain().toggleOrderedList().run();
    expect(instance.getHTML()).toContain('<ol>');

    instance.chain().toggleTaskList().run();
    expect(instance.getHTML()).toContain('data-type="taskList"');
    expect(instance.getHTML()).toContain('data-type="taskItem"');

    instance.chain().toggleTaskList().toggleBlockquote().run();
    expect(instance.getHTML()).toContain('<blockquote>');
  });

  it('manages links and images including base64 data URLs', () => {
    const instance = createHeadlessEditor('<p>Visit site</p>');
    instance.commands.selectAll();

    instance.chain().setLink({ href: 'https://tiptap.dev' }).run();
    expect(instance.getHTML()).toContain('href="https://tiptap.dev"');

    instance.chain().unsetLink().run();
    expect(instance.getHTML()).not.toContain('href="https://tiptap.dev"');

    const dataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    instance.chain().setImage({ src: dataUrl, alt: 'Pixel' }).run();
    const json = instance.getJSON();
    const imageNode = json.content?.find((node) => node.type === 'image');
    expect(imageNode?.attrs?.src).toBe(dataUrl);
    expect(imageNode?.attrs?.alt).toBe('Pixel');
  });

  it('creates and manipulates tables and syntax-highlighted code blocks', () => {
    const instance = createHeadlessEditor('<p>Start</p>');

    instance
      .chain()
      .insertTable({ rows: 2, cols: 2, withHeaderRow: true })
      .run();
    expect(instance.isActive('table')).toBe(true);
    expect(instance.getHTML()).toContain('<table');
    expect(instance.getHTML()).toContain('<th');

    instance.chain().addRowAfter().run();
    const tableNode = instance
      .getJSON()
      .content?.find((node) => node.type === 'table');
    expect(tableNode?.content?.length).toBe(3);

    instance.chain().addColumnAfter().run();
    const updatedTable = instance
      .getJSON()
      .content?.find((node) => node.type === 'table');
    const firstRow = updatedTable?.content?.[0];
    expect(firstRow && 'content' in firstRow ? firstRow.content?.length : 0).toBe(3);

    instance.chain().deleteTable().run();
    expect(instance.isActive('table')).toBe(false);

    instance.chain().setCodeBlock({ language: 'typescript' }).run();
    expect(instance.isActive('codeBlock')).toBe(true);
    expect(instance.getAttributes('codeBlock').language).toBe('typescript');
    instance
      .chain()
      .updateAttributes('codeBlock', { language: 'python' })
      .run();
    expect(instance.getAttributes('codeBlock').language).toBe('python');
  });
});
