import type { EditorState } from '@tiptap/pm/state';
import { findTable, isInTable, selectedRect, TableMap } from '@tiptap/pm/tables';
import { useTiptap, useTiptapState } from '@tiptap/react';
import {
  Columns3,
  Plus,
  Rows3,
  TableProperties,
  Trash2,
} from 'lucide-react';
import styles from './TableControls.module.css';

function getTableBounds(state: EditorState): {
  rows: number;
  cols: number;
  allRowsSelected: boolean;
  allColsSelected: boolean;
} | null {
  if (!isInTable(state)) {
    const found = findTable(state.selection.$from);
    if (!found) {
      return null;
    }
    const map = TableMap.get(found.node);
    return {
      rows: map.height,
      cols: map.width,
      allRowsSelected: false,
      allColsSelected: false,
    };
  }

  const rect = selectedRect(state);
  return {
    rows: rect.map.height,
    cols: rect.map.width,
    allRowsSelected: rect.top === 0 && rect.bottom === rect.map.height,
    allColsSelected: rect.left === 0 && rect.right === rect.map.width,
  };
}

export function TableControls() {
  const { editor } = useTiptap();

  const state = useTiptapState(({ editor: current }) => {
    const visible = current.isEditable && current.isActive('table');
    const bounds = visible ? getTableBounds(current.state) : null;

    return {
      visible,
      canAddColumnBefore: current.can().addColumnBefore(),
      canAddColumnAfter: current.can().addColumnAfter(),
      canDeleteColumn:
        current.can().deleteColumn() &&
        bounds !== null &&
        bounds.cols > 1 &&
        !bounds.allColsSelected,
      canAddRowBefore: current.can().addRowBefore(),
      canAddRowAfter: current.can().addRowAfter(),
      canDeleteRow:
        current.can().deleteRow() &&
        bounds !== null &&
        bounds.rows > 1 &&
        !bounds.allRowsSelected,
      canToggleHeaderRow: current.can().toggleHeaderRow(),
      canMergeOrSplit: current.can().mergeOrSplit(),
      canDeleteTable: current.can().deleteTable(),
    };
  });

  if (!state.visible) {
    return null;
  }

  return (
    <div
      className={styles.bar}
      role="toolbar"
      aria-label="Table controls"
    >
      <span className={styles.label}>Table:</span>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canAddRowBefore}
        onClick={() => editor.chain().focus().addRowBefore().run()}
      >
        <Plus size={12} aria-hidden="true" />
        <Rows3 size={12} aria-hidden="true" />
        Row Before
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canAddRowAfter}
        onClick={() => editor.chain().focus().addRowAfter().run()}
      >
        <Plus size={12} aria-hidden="true" />
        <Rows3 size={12} aria-hidden="true" />
        Row After
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canDeleteRow}
        onClick={() => editor.chain().focus().deleteRow().run()}
      >
        Delete Row
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canAddColumnBefore}
        onClick={() => editor.chain().focus().addColumnBefore().run()}
      >
        <Plus size={12} aria-hidden="true" />
        <Columns3 size={12} aria-hidden="true" />
        Col Before
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canAddColumnAfter}
        onClick={() => editor.chain().focus().addColumnAfter().run()}
      >
        <Plus size={12} aria-hidden="true" />
        <Columns3 size={12} aria-hidden="true" />
        Col After
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canDeleteColumn}
        onClick={() => editor.chain().focus().deleteColumn().run()}
      >
        Delete Col
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canToggleHeaderRow}
        onClick={() => editor.chain().focus().toggleHeaderRow().run()}
      >
        <TableProperties size={12} aria-hidden="true" />
        Header Row
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={!state.canMergeOrSplit}
        onClick={() => editor.chain().focus().mergeOrSplit().run()}
      >
        Merge / Split
      </button>
      <button
        type="button"
        className={`${styles.button} ${styles.danger}`}
        disabled={!state.canDeleteTable}
        onClick={() => editor.chain().focus().deleteTable().run()}
      >
        <Trash2 size={12} aria-hidden="true" />
        Delete Table
      </button>
    </div>
  );
}
