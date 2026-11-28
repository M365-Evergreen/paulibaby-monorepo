import { useEffect, useId, useRef } from 'react';
import type { MouseEvent } from 'react';
import styles from './Modal.module.css';
import type { ModalProps, ModalSize } from './component.types';

const SIZE_CLASS: Record<ModalSize, string> = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
};

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  confirmClose,
  closeOnBackdropClick = true,
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (open) {
      if (!dialog.open) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    const handleCancel = (event: Event) => {
      event.preventDefault();
      if (confirmClose && !confirmClose()) {
        return;
      }
      onClose();
    };

    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
    };
  }, [confirmClose, onClose]);

  const attemptClose = () => {
    if (confirmClose && !confirmClose()) {
      return;
    }
    onClose();
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (!closeOnBackdropClick) {
      return;
    }
    if (event.target === dialogRef.current) {
      attemptClose();
    }
  };

  const dialogClassName = [styles.dialog, SIZE_CLASS[size], className]
    .filter(Boolean)
    .join(' ');

  return (
    <dialog
      ref={dialogRef}
      className={dialogClassName}
      aria-labelledby={titleId}
      onClick={handleDialogClick}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close modal"
            onClick={attemptClose}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </header>
        <div className={styles.body}>{children}</div>
        {footer !== undefined && footer !== null && (
          <footer className={styles.footer}>{footer}</footer>
        )}
      </div>
    </dialog>
  );
}

export default Modal;
