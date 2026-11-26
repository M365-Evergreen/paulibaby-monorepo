import type { FC } from 'react';

import styles from './Documents.module.css';

export interface DocumentsProps {
  onOpenStorageInWorkspace?: () => void;
}

export const Documents: FC<DocumentsProps> = ({ onOpenStorageInWorkspace }) => {
  return (
    <section className={styles.panel} aria-label="Documents overview">
      <p className={styles.description}>
        Browse workspace knowledge artifacts and R2-backed files managed by the{' '}
        <code>cf-ai-paulibaby</code> agent.
      </p>
      <ul className={styles.list}>
        <li className={styles.card}>
          <h2 className={styles.cardTitle}>R2 Object Storage</h2>
          <p className={styles.cardMeta}>
            Remote storage is protected by user authentication in deployed environments.
          </p>
        </li>
        <li className={styles.card}>
          <h2 className={styles.cardTitle}>D1 Session Metadata</h2>
          <p className={styles.cardMeta}>
            Conversation transcripts and pending file-write approvals are persisted per session.
          </p>
        </li>
      </ul>
      {onOpenStorageInWorkspace && (
        <div>
          <button type="button" onClick={onOpenStorageInWorkspace}>
            Open Workspace Inspector
          </button>
        </div>
      )}
    </section>
  );
};

export default Documents;
