import type { Extensions } from '@tiptap/core';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';
import { createSlashCommandExtension } from './slashCommand';

export interface CodeLanguageOption {
  readonly value: string;
  readonly label: string;
}

export const SUPPORTED_CODE_LANGUAGES: readonly CodeLanguageOption[] = [
  { value: 'plaintext', label: 'Plain Text' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'xml', label: 'HTML / XML' },
  { value: 'css', label: 'CSS' },
  { value: 'scss', label: 'SCSS' },
  { value: 'json', label: 'JSON' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'yaml', label: 'YAML' },
  { value: 'bash', label: 'Bash' },
  { value: 'shell', label: 'Shell' },
  { value: 'python', label: 'Python' },
  { value: 'rust', label: 'Rust' },
  { value: 'go', label: 'Go' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'sql', label: 'SQL' },
  { value: 'graphql', label: 'GraphQL' },
  { value: 'diff', label: 'Diff' },
] as const;

const publisherLowlight = createLowlight(common);

const PublisherCodeBlock = CodeBlockLowlight.extend({
  renderMarkdown: (node, h) => {
    const rawLanguage =
      typeof node.attrs?.language === 'string' ? node.attrs.language : '';
    const language = rawLanguage.replace(/`/g, '').trim();
    const content = node.content ? h.renderChildren(node.content) : '';
    const backtickRuns = content.match(/`+/g);
    const maxBackticks = backtickRuns
      ? backtickRuns.reduce((max, run) => Math.max(max, run.length), 0)
      : 0;
    const fence = '`'.repeat(Math.max(3, maxBackticks + 1));

    if (!node.content || node.content.length === 0) {
      return `${fence}${language}\n\n${fence}`;
    }

    return `${fence}${language}\n${content}\n${fence}`;
  },
});

export interface CreatePublisherExtensionsOptions {
  placeholder?: string;
  onOpenLinkDialog?: () => void;
  onOpenImageDialog?: () => void;
}

export function createPublisherExtensions(
  options: CreatePublisherExtensionsOptions = {},
): Extensions {
  return [
    StarterKit.configure({
      codeBlock: false,
      heading: {
        levels: [1, 2, 3, 4, 5, 6],
      },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        defaultProtocol: 'https',
      },
    }),
    TaskList,
    TaskItem.configure({
      nested: true,
    }),
    TableKit.configure({
      table: {
        resizable: true,
        renderWrapper: true,
      },
    }),
    Image.configure({
      allowBase64: true,
    }),
    PublisherCodeBlock.configure({
      lowlight: publisherLowlight,
      enableTabIndentation: true,
      defaultLanguage: 'plaintext',
    }),
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
    Highlight.configure({
      multicolor: false,
    }),
    Placeholder.configure({
      placeholder:
        options.placeholder ?? 'Start writing your document or web content…',
    }),
    CharacterCount,
    Markdown.configure({
      markedOptions: {
        gfm: true,
      },
    }),
    createSlashCommandExtension({
      onOpenLinkDialog: options.onOpenLinkDialog,
      onOpenImageDialog: options.onOpenImageDialog,
    }),
  ];
}
