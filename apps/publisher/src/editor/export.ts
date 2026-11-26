import type { Editor } from '@tiptap/core';

export type ExportFormat = 'html' | 'markdown' | 'json';

export interface ExportResult {
  content: string;
  mimeType: string;
  extension: string;
  filename: string;
}

export function slugifyTitle(title?: string): string {
  const normalized = (title ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'document';
}

export function exportEditorContent(
  editor: Editor,
  format: ExportFormat,
  title?: string,
): ExportResult {
  const baseName = slugifyTitle(title);

  switch (format) {
    case 'html': {
      return {
        content: editor.getHTML(),
        mimeType: 'text/html;charset=utf-8',
        extension: 'html',
        filename: `${baseName}.html`,
      };
    }
    case 'markdown': {
      const markdown =
        typeof editor.getMarkdown === 'function' ? editor.getMarkdown() : '';
      return {
        content: markdown,
        mimeType: 'text/markdown;charset=utf-8',
        extension: 'md',
        filename: `${baseName}.md`,
      };
    }
    case 'json': {
      return {
        content: JSON.stringify(editor.getJSON(), null, 2),
        mimeType: 'application/json;charset=utf-8',
        extension: 'json',
        filename: `${baseName}.json`,
      };
    }
  }
}
