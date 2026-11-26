import { useEffect, useState } from 'react';
import { useTiptap } from '@tiptap/react';
import { Check, Copy, Download, X } from 'lucide-react';
import { exportEditorContent, type ExportFormat } from '../editor/export';
import styles from './Dialog.module.css';

export interface ExportDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
}

const FORMAT_LABELS: ReadonlyArray<{ id: ExportFormat; label: string }> = [
  { id: 'html', label: 'HTML' },
  { id: 'markdown', label: 'Markdown' },
  { id: 'json', label: 'JSON' },
];

export function ExportDialog({ open, title, onClose }: ExportDialogProps) {
  const { editor } = useTiptap();
  const [format, setFormat] = useState<ExportFormat>('html');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setCopied(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const exported = exportEditorContent(editor, format, title);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exported.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([exported.content], { type: exported.mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = exported.filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`${styles.dialog} ${styles.dialogWide}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-dialog-title"
      >
        <div className={styles.header}>
          <h2 id="export-dialog-title" className={styles.title}>
            Export Content
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close export dialog"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.tabs} role="tablist" aria-label="Export format">
            {FORMAT_LABELS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                className={styles.tab}
                aria-selected={format === tab.id}
                onClick={() => {
                  setFormat(tab.id);
                  setCopied(false);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <textarea
            className={styles.codePreview}
            aria-label="Export output"
            readOnly
            value={exported.content}
          />
        </div>

        <div className={styles.footer}>
          <span className={styles.spacer}>{exported.filename}</span>
          <button type="button" className={styles.button} onClick={handleCopy}>
            {copied ? (
              <>
                <Check size={14} aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy size={14} aria-hidden="true" />
                Copy
              </>
            )}
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.primary}`}
            onClick={handleDownload}
          >
            <Download size={14} aria-hidden="true" />
            Download {exported.extension.toUpperCase()}
          </button>
        </div>
      </div>
    </div>
  );
}
