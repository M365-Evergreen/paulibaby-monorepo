import { shift } from '@floating-ui/dom';
import { Extension, type Editor, type Range } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import { ReactRenderer } from '@tiptap/react';
import Suggestion, {
  exitSuggestion,
  type SuggestionOptions,
  type SuggestionProps,
} from '@tiptap/suggestion';
import {
  SlashCommandMenu,
  type SlashCommandMenuHandle,
  type SlashCommandMenuProps,
} from '../components/SlashCommandMenu';

export const SlashCommandPluginKey = new PluginKey('slashCommand');

export interface SlashCommandContext {
  editor: Editor;
  range: Range;
}

export interface SlashCommandItem {
  id: string;
  title: string;
  description: string;
  category: 'text' | 'lists' | 'blocks' | 'insert';
  keywords: readonly string[];
  shortcutHint?: string;
  command: (ctx: SlashCommandContext) => void;
}

export interface CreateSlashCommandItemsOptions {
  onOpenLinkDialog?: () => void;
  onOpenImageDialog?: () => void;
}

export function createSlashCommandItems(
  callbacks: CreateSlashCommandItemsOptions = {},
): SlashCommandItem[] {
  return [
    {
      id: 'paragraph',
      title: 'Paragraph',
      description: 'Plain body text block',
      category: 'text',
      keywords: ['p', 'text', 'body', 'normal', 'paragraph'],
      shortcutHint: 'P',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).setParagraph().run();
      },
    },
    {
      id: 'heading-1',
      title: 'Heading 1',
      description: 'Large section title',
      category: 'text',
      keywords: ['h1', 'heading1', 'title', 'heading'],
      shortcutHint: 'H1',
      command: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .setHeading({ level: 1 })
          .run();
      },
    },
    {
      id: 'heading-2',
      title: 'Heading 2',
      description: 'Medium section heading',
      category: 'text',
      keywords: ['h2', 'heading2', 'subtitle', 'heading'],
      shortcutHint: 'H2',
      command: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .setHeading({ level: 2 })
          .run();
      },
    },
    {
      id: 'heading-3',
      title: 'Heading 3',
      description: 'Small subsection heading',
      category: 'text',
      keywords: ['h3', 'heading3', 'subheading', 'heading'],
      shortcutHint: 'H3',
      command: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .setHeading({ level: 3 })
          .run();
      },
    },
    {
      id: 'bullet-list',
      title: 'Bullet List',
      description: 'Unordered bulleted list',
      category: 'lists',
      keywords: ['ul', 'bullet', 'unordered', 'list'],
      shortcutHint: '•',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).toggleBulletList().run();
      },
    },
    {
      id: 'ordered-list',
      title: 'Ordered List',
      description: 'Numbered sequential list',
      category: 'lists',
      keywords: ['ol', 'numbered', 'ordered', 'list'],
      shortcutHint: '1.',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).toggleOrderedList().run();
      },
    },
    {
      id: 'task-list',
      title: 'Task List',
      description: 'Checklist with checkboxes',
      category: 'lists',
      keywords: ['todo', 'checklist', 'tasks', 'checkbox', 'tasklist'],
      shortcutHint: '[ ]',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).toggleTaskList().run();
      },
    },
    {
      id: 'blockquote',
      title: 'Blockquote',
      description: 'Highlighted quote block',
      category: 'blocks',
      keywords: ['quote', 'blockquote', 'callout', 'cite'],
      shortcutHint: '>',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).toggleBlockquote().run();
      },
    },
    {
      id: 'code-block',
      title: 'Code Block',
      description: 'Syntax-highlighted code fence',
      category: 'blocks',
      keywords: ['code', 'codeblock', 'pre', 'snippet'],
      shortcutHint: '```',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
      },
    },
    {
      id: 'table',
      title: 'Table',
      description: 'Insert 3×3 table with header',
      category: 'blocks',
      keywords: ['table', 'grid', 'rows', 'columns'],
      shortcutHint: '3×3',
      command: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run();
      },
    },
    {
      id: 'horizontal-rule',
      title: 'Horizontal Rule',
      description: 'Visual section divider',
      category: 'blocks',
      keywords: ['hr', 'divider', 'line', 'separator', 'rule'],
      shortcutHint: '---',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).setHorizontalRule().run();
      },
    },
    {
      id: 'image',
      title: 'Image',
      description: 'Insert image from URL or file',
      category: 'insert',
      keywords: ['img', 'image', 'photo', 'picture', 'media'],
      shortcutHint: 'IMG',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).run();
        callbacks.onOpenImageDialog?.();
      },
    },
    {
      id: 'link',
      title: 'Link',
      description: 'Insert hyperlink at cursor',
      category: 'insert',
      keywords: ['link', 'url', 'href', 'hyperlink'],
      shortcutHint: '⌘K',
      command: ({ editor, range }) => {
        editor.chain().focus().deleteRange(range).run();
        callbacks.onOpenLinkDialog?.();
      },
    },
  ];
}

function getMatchRank(item: SlashCommandItem, normalizedQuery: string): number {
  const titleLower = item.title.toLowerCase();
  if (titleLower.startsWith(normalizedQuery)) {
    return 0;
  }
  if (item.keywords.some((kw) => kw.toLowerCase() === normalizedQuery)) {
    return 1;
  }
  if (item.keywords.some((kw) => kw.toLowerCase().startsWith(normalizedQuery))) {
    return 2;
  }
  if (titleLower.includes(normalizedQuery)) {
    return 3;
  }
  if (item.keywords.some((kw) => kw.toLowerCase().includes(normalizedQuery))) {
    return 4;
  }
  if (item.description.toLowerCase().includes(normalizedQuery)) {
    return 5;
  }
  return -1;
}

export function filterSlashCommandItems(
  items: readonly SlashCommandItem[],
  query: string,
): SlashCommandItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...items];
  }

  return items
    .map((item, index) => ({
      item,
      index,
      rank: getMatchRank(item, normalized),
    }))
    .filter((entry) => entry.rank !== -1)
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.index - b.index))
    .map((entry) => entry.item);
}

export interface SlashCommandOptions {
  suggestion: Omit<
    SuggestionOptions<SlashCommandItem, SlashCommandItem>,
    'editor'
  >;
  onOpenLinkDialog?: () => void;
  onOpenImageDialog?: () => void;
}

export const SlashCommand = Extension.create<SlashCommandOptions>({
  name: 'slashCommand',

  addOptions() {
    return {
      onOpenLinkDialog: undefined,
      onOpenImageDialog: undefined,
      suggestion: {
        char: '/',
        pluginKey: SlashCommandPluginKey,
        allowedPrefixes: [' '],
        startOfLine: false,
        allowSpaces: false,
        minQueryLength: 0,
        debounce: 0,
        placement: 'bottom-start',
        offset: { mainAxis: 6, crossAxis: 0 },
        flip: true,
        dismissOnOutsideClick: true,
        floatingUi: {
          strategy: 'fixed',
          middleware: [shift({ padding: 8 })],
        },
        command: ({ editor, range, props }) => {
          props.command({ editor, range });
        },
        allow: ({ editor, state, range }) => {
          if (!editor.isEditable) {
            return false;
          }

          const { $from } = state.selection;
          if (
            $from.parent.type.spec.code ||
            $from.parent.type.name === 'codeBlock'
          ) {
            return false;
          }

          const codeMark = state.schema.marks.code;
          if (codeMark) {
            if ($from.marks().some((mark) => mark.type === codeMark)) {
              return false;
            }
            if (state.storedMarks?.some((mark) => mark.type === codeMark)) {
              return false;
            }
            if (
              range.from < range.to &&
              state.doc.rangeHasMark(range.from, range.to, codeMark)
            ) {
              return false;
            }
          }

          return true;
        },
      },
    };
  },

  addProseMirrorPlugins() {
    const catalogItems = createSlashCommandItems({
      onOpenLinkDialog: this.options.onOpenLinkDialog,
      onOpenImageDialog: this.options.onOpenImageDialog,
    });

    return [
      Suggestion<SlashCommandItem, SlashCommandItem>({
        editor: this.editor,
        initialItems: catalogItems,
        items: ({ query }) => filterSlashCommandItems(catalogItems, query),
        render: () => {
          let component: ReactRenderer<
            SlashCommandMenuHandle,
            SlashCommandMenuProps
          > | null = null;
          let unmount: (() => void) | null = null;

          const resolveProps = (
            props: SuggestionProps<SlashCommandItem, SlashCommandItem>,
          ): SlashCommandMenuProps => {
            if (!props.loading) {
              return props;
            }
            return {
              ...props,
              items: filterSlashCommandItems(catalogItems, props.query),
              loading: false,
            };
          };

          return {
            onStart: (props) => {
              component = new ReactRenderer(SlashCommandMenu, {
                props: resolveProps(props),
                editor: props.editor,
              });
              component.element.style.zIndex = '40';
              unmount = props.mount(component.element);
            },
            onUpdate: (props) => {
              component?.updateProps(resolveProps(props));
            },
            onKeyDown: (props) => {
              if (props.event.key === 'Escape' || props.event.key === 'Esc') {
                return component?.ref?.onKeyDown(props) ?? true;
              }
              return component?.ref?.onKeyDown(props) ?? false;
            },
            onExit: () => {
              unmount?.();
              unmount = null;
              component?.destroy();
              component = null;
            },
          };
        },
        ...this.options.suggestion,
      }),
    ];
  },
});

export function dismissSlashCommand(editor: Editor | null | undefined): void {
  if (!editor || editor.isDestroyed) {
    return;
  }
  const pluginState = SlashCommandPluginKey.getState(editor.state) as
    | { active?: boolean }
    | undefined;
  if (pluginState?.active) {
    exitSuggestion(editor.view, SlashCommandPluginKey);
  }
}

export function createSlashCommandExtension(
  options: CreateSlashCommandItemsOptions = {},
) {
  return SlashCommand.configure({
    onOpenLinkDialog: options.onOpenLinkDialog,
    onOpenImageDialog: options.onOpenImageDialog,
  });
}
