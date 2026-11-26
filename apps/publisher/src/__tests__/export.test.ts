import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { exportEditorContent, slugifyTitle } from '../editor/export';
import { createPublisherExtensions } from '../editor/extensions';

describe('exportEditorContent', () => {
  let editor: Editor | null = null;

  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  it('exports HTML, GFM Markdown, and JSON matching current editor state', () => {
    editor = new Editor({
      extensions: createPublisherExtensions(),
      content: {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Release Notes' }],
          },
          {
            type: 'paragraph',
            content: [
              { type: 'text', text: 'Read ' },
              {
                type: 'text',
                marks: [{ type: 'bold' }],
                text: 'carefully',
              },
              { type: 'text', text: ' on ' },
              {
                type: 'text',
                marks: [{ type: 'link', attrs: { href: 'https://example.com' } }],
                text: 'Example',
              },
            ],
          },
          {
            type: 'blockquote',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Important note' }],
              },
            ],
          },
          {
            type: 'codeBlock',
            attrs: { language: 'typescript' },
            content: [{ type: 'text', text: 'const x: number = 1;' }],
          },
        ],
      },
    });

    const htmlResult = exportEditorContent(editor, 'html', 'Release Notes!');
    expect(htmlResult.filename).toBe('release-notes.html');
    expect(htmlResult.content).toBe(editor.getHTML());
    expect(htmlResult.content).toContain('<h1>Release Notes</h1>');
    expect(htmlResult.content).toContain('<strong>carefully</strong>');

    const mdResult = exportEditorContent(editor, 'markdown', 'Release Notes!');
    expect(mdResult.filename).toBe('release-notes.md');
    expect(mdResult.content).toBe(editor.getMarkdown());
    expect(mdResult.content).toContain('# Release Notes');
    expect(mdResult.content).toContain('**carefully**');
    expect(mdResult.content).toContain('[Example](https://example.com)');
    expect(mdResult.content).toContain('> Important note');
    expect(mdResult.content).toContain('```typescript');

    const jsonResult = exportEditorContent(editor, 'json', 'Release Notes!');
    expect(jsonResult.filename).toBe('release-notes.json');
    expect(JSON.parse(jsonResult.content)).toEqual(editor.getJSON());
  });

  it('uses dynamically sized backtick fences when code blocks contain backtick runs', () => {
    const nestedTripleCode = 'const fence = "```js\ncode\n```";';
    editor = new Editor({
      extensions: createPublisherExtensions(),
      content: {
        type: 'doc',
        content: [
          {
            type: 'codeBlock',
            attrs: { language: 'typescript' },
            content: [{ type: 'text', text: nestedTripleCode }],
          },
          {
            type: 'codeBlock',
            attrs: { language: 'markdown' },
            content: [{ type: 'text', text: '````nested````' }],
          },
        ],
      },
    });

    const mdResult = exportEditorContent(editor, 'markdown', 'Fence Test');
    expect(mdResult.content).toContain(
      `\`\`\`\`typescript\n${nestedTripleCode}\n\`\`\`\``,
    );
    expect(mdResult.content).toContain(
      '`````markdown\n````nested````\n`````',
    );

    // Verify @tiptap/markdown round-trips 4+ backtick fences back into codeBlock nodes cleanly
    editor.commands.setContent(mdResult.content, { contentType: 'markdown' });
    const roundTripped = editor.getJSON();
    const codeBlocks =
      roundTripped.content?.filter((node) => node.type === 'codeBlock') ?? [];
    expect(codeBlocks).toHaveLength(2);
    expect(codeBlocks[0]).toMatchObject({
      type: 'codeBlock',
      attrs: { language: 'typescript' },
      content: [{ type: 'text', text: nestedTripleCode }],
    });
    expect(codeBlocks[1]).toMatchObject({
      type: 'codeBlock',
      attrs: { language: 'markdown' },
      content: [{ type: 'text', text: '````nested````' }],
    });
  });

  it('slugifies empty and punctuated titles safely', () => {
    expect(slugifyTitle('')).toBe('document');
    expect(slugifyTitle('   ')).toBe('document');
    expect(slugifyTitle('Hello, World! 2026')).toBe('hello-world-2026');
  });
});
