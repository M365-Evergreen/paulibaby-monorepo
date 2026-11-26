import { useTiptap, useTiptapState } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  SquareCode,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react';
import { SUPPORTED_CODE_LANGUAGES } from '../editor/extensions';
import styles from './EditorToolbar.module.css';

export interface EditorToolbarProps {
  onOpenLinkDialog: () => void;
  onOpenImageDialog: () => void;
}

type HeadingBlockValue = 'paragraph' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

export function EditorToolbar({
  onOpenLinkDialog,
  onOpenImageDialog,
}: EditorToolbarProps) {
  const { editor } = useTiptap();

  const state = useTiptapState(({ editor: current }) => {
    const headingLevel = ([1, 2, 3, 4, 5, 6] as const).find((level) =>
      current.isActive('heading', { level }),
    );
    const blockType: HeadingBlockValue = headingLevel
      ? (`h${headingLevel}` as HeadingBlockValue)
      : 'paragraph';

    return {
      isEditable: current.isEditable,
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
      blockType,
      isBold: current.isActive('bold'),
      isItalic: current.isActive('italic'),
      isUnderline: current.isActive('underline'),
      isStrike: current.isActive('strike'),
      isCode: current.isActive('code'),
      isHighlight: current.isActive('highlight'),
      isAlignLeft: current.isActive({ textAlign: 'left' }),
      isAlignCenter: current.isActive({ textAlign: 'center' }),
      isAlignRight: current.isActive({ textAlign: 'right' }),
      isBulletList: current.isActive('bulletList'),
      isOrderedList: current.isActive('orderedList'),
      isTaskList: current.isActive('taskList'),
      isBlockquote: current.isActive('blockquote'),
      isCodeBlock: current.isActive('codeBlock'),
      codeLanguage:
        (current.getAttributes('codeBlock').language as string | undefined) ??
        'plaintext',
      isLink: current.isActive('link'),
      isTable: current.isActive('table'),
    };
  });

  const disabled = !state.isEditable;

  const handleBlockTypeChange = (value: HeadingBlockValue) => {
    if (value === 'paragraph') {
      editor.chain().focus().setParagraph().run();
      return;
    }
    const level = Number(value.slice(1)) as 1 | 2 | 3 | 4 | 5 | 6;
    editor.chain().focus().setHeading({ level }).run();
  };

  const handleCodeLanguageChange = (language: string) => {
    editor.chain().focus().updateAttributes('codeBlock', { language }).run();
  };

  return (
    <div
      className={styles.toolbar}
      role="toolbar"
      aria-label="Formatting toolbar"
    >
      <div className={styles.group}>
        <button
          type="button"
          className={styles.button}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          disabled={disabled || !state.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          disabled={disabled || !state.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 size={16} aria-hidden="true" />
        </button>
      </div>

      <span className={styles.divider} aria-hidden="true" />

      <div className={styles.group}>
        <select
          className={styles.select}
          aria-label="Block type"
          value={state.blockType}
          disabled={disabled}
          onChange={(event) =>
            handleBlockTypeChange(event.target.value as HeadingBlockValue)
          }
        >
          <option value="paragraph">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
          <option value="h5">Heading 5</option>
          <option value="h6">Heading 6</option>
        </select>
      </div>

      <span className={styles.divider} aria-hidden="true" />

      <div className={styles.group}>
        <button
          type="button"
          className={styles.button}
          aria-label="Bold"
          aria-pressed={state.isBold}
          title="Bold (Ctrl+B)"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Italic"
          aria-pressed={state.isItalic}
          title="Italic (Ctrl+I)"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Underline"
          aria-pressed={state.isUnderline}
          title="Underline (Ctrl+U)"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Strikethrough"
          aria-pressed={state.isStrike}
          title="Strikethrough"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Inline code"
          aria-pressed={state.isCode}
          title="Inline code"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Highlight"
          aria-pressed={state.isHighlight}
          title="Highlight text"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        >
          <Highlighter size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Clear formatting"
          title="Clear formatting"
          disabled={disabled}
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <RemoveFormatting size={16} aria-hidden="true" />
        </button>
      </div>

      <span className={styles.divider} aria-hidden="true" />

      <div className={styles.group}>
        <button
          type="button"
          className={styles.button}
          aria-label="Align left"
          aria-pressed={state.isAlignLeft}
          title="Align left"
          disabled={disabled}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          <AlignLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Align center"
          aria-pressed={state.isAlignCenter}
          title="Align center"
          disabled={disabled}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          <AlignCenter size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Align right"
          aria-pressed={state.isAlignRight}
          title="Align right"
          disabled={disabled}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          <AlignRight size={16} aria-hidden="true" />
        </button>
      </div>

      <span className={styles.divider} aria-hidden="true" />

      <div className={styles.group}>
        <button
          type="button"
          className={styles.button}
          aria-label="Bullet list"
          aria-pressed={state.isBulletList}
          title="Bullet list"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Ordered list"
          aria-pressed={state.isOrderedList}
          title="Ordered list"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Task list"
          aria-pressed={state.isTaskList}
          title="Task checklist"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <ListChecks size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Blockquote"
          aria-pressed={state.isBlockquote}
          title="Blockquote"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Code block"
          aria-pressed={state.isCodeBlock}
          title="Code block"
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <SquareCode size={16} aria-hidden="true" />
        </button>
        {state.isCodeBlock && (
          <select
            className={styles.select}
            aria-label="Code language"
            value={state.codeLanguage}
            disabled={disabled}
            onChange={(event) => handleCodeLanguageChange(event.target.value)}
          >
            {SUPPORTED_CODE_LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className={styles.button}
          aria-label="Horizontal rule"
          title="Insert horizontal divider"
          disabled={disabled}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus size={16} aria-hidden="true" />
        </button>
      </div>

      <span className={styles.divider} aria-hidden="true" />

      <div className={styles.group}>
        <button
          type="button"
          className={styles.button}
          aria-label="Link"
          aria-pressed={state.isLink}
          title="Insert or edit link (Ctrl+K)"
          disabled={disabled}
          onClick={onOpenLinkDialog}
        >
          <Link2 size={16} aria-hidden="true" />
        </button>
        {state.isLink && (
          <button
            type="button"
            className={styles.button}
            aria-label="Remove link"
            title="Remove link"
            disabled={disabled}
            onClick={() =>
              editor.chain().focus().extendMarkRange('link').unsetLink().run()
            }
          >
            <Unlink size={16} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className={styles.button}
          aria-label="Insert image"
          title="Insert image"
          disabled={disabled}
          onClick={onOpenImageDialog}
        >
          <ImagePlus size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.button}
          aria-label="Insert table"
          aria-pressed={state.isTable}
          title="Insert 3x3 table"
          disabled={disabled}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          <Table2 size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
