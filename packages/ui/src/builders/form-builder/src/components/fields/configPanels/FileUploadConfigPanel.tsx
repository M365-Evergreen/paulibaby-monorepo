/**
 * File Upload Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function FileUploadConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const fileConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>File Upload Settings</h4>
        <div className={styles.field}>
          <label htmlFor="file-accept" className={styles.label}>Accepted File Types</label>
          <input
            id="file-accept"
            type="text"
            className={styles.input}
            value={Array.isArray(fileConfig.accept) ? fileConfig.accept.join(', ') : (fileConfig.accept || '')}
            onChange={(e) => {
              const types = e.target.value
                .split(',')
                .map((t) => t.trim())
                .filter((t) => t);
              onChange({ accept: types });
            }}
            placeholder="image/*, .pdf, .docx"
          />
          <p className={styles.help}>Comma-separated MIME types or extensions</p>
        </div>
        <div className={styles.field}>
          <label htmlFor="file-maxSize" className={styles.label}>Max File Size (MB)</label>
          <input
            id="file-maxSize"
            type="number"
            className={styles.input}
            value={fileConfig.maxSize || 10}
            onChange={(e) => onChange({ maxSize: Number(e.target.value) || 10 })}
            min={1}
            max={1000}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={fileConfig.multiple}
              onChange={(e) => onChange({ multiple: e.target.checked })}
            />
            <span className={styles.checkboxText}>Allow multiple files</span>
          </label>
        </div>
        <div className={styles.field}>
          <label htmlFor="file-maxFiles" className={styles.label}>Max Files</label>
          <input
            id="file-maxFiles"
            type="number"
            className={styles.input}
            value={fileConfig.maxFiles || 10}
            onChange={(e) => onChange({ maxFiles: Number(e.target.value) || 10 })}
            min={1}
            max={100}
            disabled={!fileConfig.multiple}
          />
        </div>
      </div>
    </div>
  );
}