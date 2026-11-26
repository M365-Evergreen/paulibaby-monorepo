import { useTiptapState } from '@tiptap/react';
import type {
  PublisherViewMode,
  WebViewportPreset,
} from '../editor/persistence';
import styles from './StatusBar.module.css';

export interface StatusBarProps {
  viewMode: PublisherViewMode;
  webViewport: WebViewportPreset;
  isEditable: boolean;
  saveStatus: 'saved' | 'saving' | 'error';
}

export function StatusBar({
  viewMode,
  webViewport,
  isEditable,
  saveStatus,
}: StatusBarProps) {
  const counts = useTiptapState(({ editor }) => {
    const storage = editor.storage.characterCount as
      | { words: () => number; characters: () => number }
      | undefined;
    return {
      words: storage ? storage.words() : 0,
      characters: storage ? storage.characters() : 0,
    };
  });

  const modeLabel =
    viewMode === 'document'
      ? 'Document Mode (Page Sheet)'
      : `Web Mode (${webViewport})`;

  const statusText =
    saveStatus === 'saved'
      ? 'Saved locally'
      : saveStatus === 'saving'
        ? 'Saving…'
        : 'Local storage unavailable';

  return (
    <footer className={styles.statusBar} aria-label="Editor status">
      <div className={styles.group}>
        <span>{counts.words} words</span>
        <span>{counts.characters} characters</span>
      </div>
      <div className={styles.group}>
        <span>
          {modeLabel} · {isEditable ? 'Editing' : 'Preview'}
        </span>
        <span className={saveStatus === 'saved' ? styles.saved : undefined}>
          {statusText}
        </span>
      </div>
    </footer>
  );
}
