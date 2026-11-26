import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Tiptap, useEditor } from '@tiptap/react';
import {
  BLANK_DOCUMENT_TITLE,
  DEFAULT_DOCUMENT_TITLE,
  DEFAULT_PUBLISHER_DOC,
  EMPTY_PUBLISHER_DOC,
} from '../editor/defaults';
import { createPublisherExtensions } from '../editor/extensions';
import {
  loadPublisherState,
  savePublisherState,
  type PersistedPublisherState,
  type PublisherViewMode,
  type WebViewportPreset,
} from '../editor/persistence';
import { EditorMenus } from './EditorMenus';
import { EditorToolbar } from './EditorToolbar';
import { ExportDialog } from './ExportDialog';
import { LinkImageDialog, type DialogMode } from './LinkImageDialog';
import { ModeSwitchBar } from './ModeSwitchBar';
import { StatusBar } from './StatusBar';
import { TableControls } from './TableControls';
import styles from './PublisherApp.module.css';

export interface PublisherAppProps {
  storage?: Storage;
  saveDebounceMs?: number;
}

export function PublisherApp({
  storage,
  saveDebounceMs = 200,
}: PublisherAppProps) {
  const initialSnapshot = useMemo<PersistedPublisherState>(() => {
    const restored = loadPublisherState(storage);
    if (restored) {
      return restored;
    }
    return {
      version: 1,
      title: DEFAULT_DOCUMENT_TITLE,
      viewMode: 'document',
      webViewport: 'desktop',
      updatedAt: new Date().toISOString(),
      doc: DEFAULT_PUBLISHER_DOC,
    };
  }, [storage]);

  const [title, setTitle] = useState(initialSnapshot.title);
  const [viewMode, setViewMode] = useState<PublisherViewMode>(
    initialSnapshot.viewMode,
  );
  const [webViewport, setWebViewport] = useState<WebViewportPreset>(
    initialSnapshot.webViewport ?? 'desktop',
  );
  const [isEditable, setIsEditable] = useState(true);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>(
    'saved',
  );

  const metaRef = useRef({ title, viewMode, webViewport });
  metaRef.current = { title, viewMode, webViewport };

  const saveTimerRef = useRef<number | null>(null);
  const suppressAutoSaveRef = useRef(false);
  const extensions = useMemo(
    () =>
      createPublisherExtensions({
        onOpenLinkDialog: () => setDialogMode('link'),
        onOpenImageDialog: () => setDialogMode('image'),
      }),
    [],
  );

  const clearPendingSaveTimer = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  const persistNow = useCallback(
    (
      doc: PersistedPublisherState['doc'],
      overrideMeta?: Partial<typeof metaRef.current>,
    ) => {
      const meta = { ...metaRef.current, ...overrideMeta };
      const ok = savePublisherState(
        {
          version: 1,
          title: meta.title,
          viewMode: meta.viewMode,
          webViewport: meta.webViewport,
          updatedAt: new Date().toISOString(),
          doc,
        },
        storage,
      );
      setSaveStatus(ok ? 'saved' : 'error');
    },
    [storage],
  );

  // Using Tiptap React Composable API (<Tiptap> + useTiptap + useTiptapState) so toolbar, menus, table controls, and status bar share one editor instance via context without prop drilling.
  const editor = useEditor({
    extensions,
    content: initialSnapshot.doc,
    onUpdate: ({ editor: updatedEditor }) => {
      if (suppressAutoSaveRef.current) {
        return;
      }
      clearPendingSaveTimer();
      if (saveDebounceMs <= 0) {
        persistNow(updatedEditor.getJSON());
        return;
      }
      setSaveStatus('saving');
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        persistNow(updatedEditor.getJSON());
      }, saveDebounceMs);
    },
  });

  useEffect(() => {
    return () => {
      clearPendingSaveTimer();
    };
  }, [clearPendingSaveTimer]);

  useEffect(() => {
    if (!editor) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (!editor.isEditable) {
          return;
        }
        event.preventDefault();
        setDialogMode('link');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editor]);

  if (!editor) {
    return null;
  }

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    persistNow(editor.getJSON(), { title: nextTitle });
  };

  const handleViewModeChange = (nextMode: PublisherViewMode) => {
    setViewMode(nextMode);
    persistNow(editor.getJSON(), { viewMode: nextMode });
  };

  const handleWebViewportChange = (nextViewport: WebViewportPreset) => {
    setWebViewport(nextViewport);
    persistNow(editor.getJSON(), { webViewport: nextViewport });
  };

  const handleToggleEditable = (nextEditable: boolean) => {
    editor.setEditable(nextEditable);
    setIsEditable(nextEditable);
  };

  const handleNewBlank = () => {
    clearPendingSaveTimer();
    setTitle(BLANK_DOCUMENT_TITLE);
    suppressAutoSaveRef.current = true;
    try {
      editor.commands.setContent(EMPTY_PUBLISHER_DOC);
    } finally {
      suppressAutoSaveRef.current = false;
    }
    clearPendingSaveTimer();
    if (!editor.isEditable) {
      editor.setEditable(true);
      setIsEditable(true);
    }
    persistNow(editor.getJSON(), { title: BLANK_DOCUMENT_TITLE });
  };

  const handleResetSample = () => {
    clearPendingSaveTimer();
    setTitle(DEFAULT_DOCUMENT_TITLE);
    suppressAutoSaveRef.current = true;
    try {
      editor.commands.setContent(DEFAULT_PUBLISHER_DOC);
    } finally {
      suppressAutoSaveRef.current = false;
    }
    clearPendingSaveTimer();
    persistNow(editor.getJSON(), { title: DEFAULT_DOCUMENT_TITLE });
  };

  const workspaceClass =
    viewMode === 'document' ? styles.workspaceDocument : styles.workspaceWeb;

  const surfaceClass =
    viewMode === 'document'
      ? styles.surfaceDocument
      : webViewport === 'mobile'
        ? styles.surfaceWebMobile
        : webViewport === 'tablet'
          ? styles.surfaceWebTablet
          : styles.surfaceWebDesktop;

  return (
    <Tiptap editor={editor}>
      <div className={styles.shell}>
        <div className={styles.stickyChrome}>
          <ModeSwitchBar
            title={title}
            viewMode={viewMode}
            webViewport={webViewport}
            isEditable={isEditable}
            onTitleChange={handleTitleChange}
            onViewModeChange={handleViewModeChange}
            onWebViewportChange={handleWebViewportChange}
            onToggleEditable={handleToggleEditable}
            onNewBlank={handleNewBlank}
            onResetSample={handleResetSample}
            onOpenExport={() => setExportOpen(true)}
          />
          <EditorToolbar
            onOpenLinkDialog={() => setDialogMode('link')}
            onOpenImageDialog={() => setDialogMode('image')}
          />
          <TableControls />
        </div>

        <main className={`${styles.workspace} ${workspaceClass}`}>
          <div
            className={`${styles.surface} ${surfaceClass}`}
            data-testid="publisher-canvas"
            data-view-mode={viewMode}
            data-web-viewport={webViewport}
            data-preview-mode={isEditable ? 'edit' : 'preview'}
          >
            <Tiptap.Content />
          </div>
        </main>

        <EditorMenus
          onOpenLinkDialog={() => setDialogMode('link')}
          onOpenImageDialog={() => setDialogMode('image')}
        />

        <LinkImageDialog
          mode={dialogMode}
          onClose={() => setDialogMode(null)}
        />

        <ExportDialog
          open={exportOpen}
          title={title}
          onClose={() => setExportOpen(false)}
        />

        <StatusBar
          viewMode={viewMode}
          webViewport={webViewport}
          isEditable={isEditable}
          saveStatus={saveStatus}
        />
      </div>
    </Tiptap>
  );
}
