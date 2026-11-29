/**
 * Preview Toggle - Switch between edit and preview modes
 */

import { useFormBuilder } from '../context';
import { Icon } from 'lucide-react';
import styles from './PreviewToggle.module.css';

export function PreviewToggle() {
  const { state, togglePreview } = useFormBuilder();

  return (
    <div className={styles.toggle} role="group" aria-label="View mode">
      <button
        type="button"
        className={`${styles.button} ${!state.isPreviewMode ? styles.active : ''}`}
        onClick={() => togglePreview(false)}
        aria-pressed={!state.isPreviewMode}
        aria-label="Edit mode"
      >
        <span className={styles.icon} aria-hidden="true">
          <Icon name="Mouse" size={16} />
        </span>
        <span className={styles.label}>Edit</span>
      </button>
      <button
        type="button"
        className={`${styles.button} ${state.isPreviewMode ? styles.active : ''}`}
        onClick={() => togglePreview(true)}
        aria-pressed={state.isPreviewMode}
        aria-label="Preview mode"
      >
        <span className={styles.icon} aria-hidden="true">
          <Icon name="Eye" size={16} />
        </span>
        <span className={styles.label}>Preview</span>
      </button>
    </div>
  );
}