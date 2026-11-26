import { useTiptap, useTiptapState } from '@tiptap/react';
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus';
import {
  Bold,
  Code,
  Heading2,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  Quote,
  SquareCode,
  Strikethrough,
  Table2,
  Underline,
} from 'lucide-react';
import { SlashCommandPluginKey } from '../editor/slashCommand';
import styles from './EditorMenus.module.css';

export interface EditorMenusProps {
  onOpenLinkDialog: () => void;
  onOpenImageDialog: () => void;
}

export function EditorMenus({
  onOpenLinkDialog,
  onOpenImageDialog,
}: EditorMenusProps) {
  const { editor } = useTiptap();

  const state = useTiptapState(({ editor: current }) => ({
    isBold: current.isActive('bold'),
    isItalic: current.isActive('italic'),
    isUnderline: current.isActive('underline'),
    isStrike: current.isActive('strike'),
    isCode: current.isActive('code'),
    isHighlight: current.isActive('highlight'),
    isLink: current.isActive('link'),
  }));

  return (
    <>
      <BubbleMenu
        editor={editor}
        className={styles.menu}
        aria-label="Selection formatting menu"
        shouldShow={({ editor: current, state: editorState }) => {
          if (!current.isEditable) {
            return false;
          }
          if (editorState.selection.empty) {
            return false;
          }
          if (current.isActive('codeBlock') || current.isActive('image')) {
            return false;
          }
          return true;
        }}
      >
        <button
          type="button"
          className={styles.button}
          aria-label="Quick bold"
          aria-pressed={state.isBold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick italic"
          aria-pressed={state.isItalic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick underline"
          aria-pressed={state.isUnderline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick strikethrough"
          aria-pressed={state.isStrike}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick inline code"
          aria-pressed={state.isCode}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick highlight"
          aria-pressed={state.isHighlight}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        >
          <Highlighter size={14} aria-hidden="true" />
        </button>
        <span className={styles.separator} aria-hidden="true" />
        <button
          type="button"
          className={styles.button}
          aria-label="Quick link"
          aria-pressed={state.isLink}
          onClick={onOpenLinkDialog}
        >
          <Link2 size={14} aria-hidden="true" />
        </button>
      </BubbleMenu>

      <FloatingMenu
        editor={editor}
        className={styles.menu}
        aria-label="Block insertion menu"
        shouldShow={({ editor: current, state: editorState }) => {
          if (!current.isEditable) {
            return false;
          }
          if (SlashCommandPluginKey.getState(editorState)?.active) {
            return false;
          }
          const { $from, empty } = editorState.selection;
          if (!empty) {
            return false;
          }
          if ($from.depth !== 1) {
            return false;
          }
          return (
            $from.parent.type.name === 'paragraph' &&
            $from.parent.content.size === 0
          );
        }}
      >
        <button
          type="button"
          className={styles.button}
          aria-label="Quick heading"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          <Heading2 size={14} aria-hidden="true" />
          <span>Heading</span>
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick task list"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <ListChecks size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick blockquote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick code block"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <SquareCode size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick table"
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          <Table2 size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Quick image"
          onClick={onOpenImageDialog}
        >
          <ImagePlus size={14} aria-hidden="true" />
        </button>
      </FloatingMenu>
    </>
  );
}
