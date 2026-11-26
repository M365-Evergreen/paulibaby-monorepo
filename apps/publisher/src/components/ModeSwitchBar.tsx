import {
  Download,
  Eye,
  FilePlus2,
  FileText,
  Globe,
  Monitor,
  Pencil,
  RotateCcw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type {
  PublisherViewMode,
  WebViewportPreset,
} from '../editor/persistence';
import styles from './ModeSwitchBar.module.css';

export interface ModeSwitchBarProps {
  title: string;
  viewMode: PublisherViewMode;
  webViewport: WebViewportPreset;
  isEditable: boolean;
  onTitleChange: (title: string) => void;
  onViewModeChange: (mode: PublisherViewMode) => void;
  onWebViewportChange: (preset: WebViewportPreset) => void;
  onToggleEditable: (editable: boolean) => void;
  onNewBlank: () => void;
  onResetSample: () => void;
  onOpenExport: () => void;
}

export function ModeSwitchBar({
  title,
  viewMode,
  webViewport,
  isEditable,
  onTitleChange,
  onViewModeChange,
  onWebViewportChange,
  onToggleEditable,
  onNewBlank,
  onResetSample,
  onOpenExport,
}: ModeSwitchBarProps) {
  return (
    <header className={styles.header}>
      <div className={styles.brandGroup}>
        <span className={styles.badge}>Publisher</span>
        <input
          type="text"
          className={styles.titleInput}
          aria-label="Document title"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
        />
      </div>

      <div className={styles.controls}>
        <div
          className={styles.segmented}
          role="group"
          aria-label="Authoring layout mode"
        >
          <button
            type="button"
            className={styles.segmentBtn}
            aria-pressed={viewMode === 'document'}
            onClick={() => onViewModeChange('document')}
          >
            <FileText size={14} aria-hidden="true" />
            Document
          </button>
          <button
            type="button"
            className={styles.segmentBtn}
            aria-pressed={viewMode === 'web'}
            onClick={() => onViewModeChange('web')}
          >
            <Globe size={14} aria-hidden="true" />
            Web
          </button>
        </div>

        {viewMode === 'web' && (
          <div
            className={styles.segmented}
            role="group"
            aria-label="Web viewport width"
          >
            <button
              type="button"
              className={styles.segmentBtn}
              aria-label="Desktop viewport"
              aria-pressed={webViewport === 'desktop'}
              onClick={() => onWebViewportChange('desktop')}
            >
              <Monitor size={14} aria-hidden="true" />
              Desktop
            </button>
            <button
              type="button"
              className={styles.segmentBtn}
              aria-label="Tablet viewport"
              aria-pressed={webViewport === 'tablet'}
              onClick={() => onWebViewportChange('tablet')}
            >
              <Tablet size={14} aria-hidden="true" />
              Tablet
            </button>
            <button
              type="button"
              className={styles.segmentBtn}
              aria-label="Mobile viewport"
              aria-pressed={webViewport === 'mobile'}
              onClick={() => onWebViewportChange('mobile')}
            >
              <Smartphone size={14} aria-hidden="true" />
              Mobile
            </button>
          </div>
        )}

        <div
          className={styles.segmented}
          role="group"
          aria-label="Editing mode"
        >
          <button
            type="button"
            className={styles.segmentBtn}
            aria-pressed={isEditable}
            onClick={() => onToggleEditable(true)}
          >
            <Pencil size={14} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            className={styles.segmentBtn}
            aria-pressed={!isEditable}
            onClick={() => onToggleEditable(false)}
          >
            <Eye size={14} aria-hidden="true" />
            Preview
          </button>
        </div>

        <button
          type="button"
          className={styles.actionBtn}
          aria-label="New blank document"
          onClick={onNewBlank}
        >
          <FilePlus2 size={14} aria-hidden="true" />
          New
        </button>

        <button
          type="button"
          className={styles.actionBtn}
          aria-label="Reset sample document"
          onClick={onResetSample}
        >
          <RotateCcw size={14} aria-hidden="true" />
          Sample
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${styles.primaryBtn}`}
          onClick={onOpenExport}
        >
          <Download size={14} aria-hidden="true" />
          Export
        </button>
      </div>
    </header>
  );
}
