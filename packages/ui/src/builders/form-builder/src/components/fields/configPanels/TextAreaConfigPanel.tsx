/**
 * TextArea Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function TextAreaConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const textAreaConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Text Area Settings</h4>
        <div className={styles.field}>
          <label htmlFor="textarea-rows" className={styles.label}>Rows</label>
          <input
            id="textarea-rows"
            type="number"
            className={styles.input}
            value={textAreaConfig.rows || 4}
            onChange={(e) => onChange({ rows: Number(e.target.value) || 4 })}
            min={1}
            max={20}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="textarea-minLength" className={styles.label}>Min Length</label>
          <input
            id="textarea-minLength"
            type="number"
            className={styles.input}
            value={textAreaConfig.minLength || ''}
            onChange={(e) => onChange({ minLength: e.target.value === '' ? undefined : Number(e.target.value) })}
            min={0}
            placeholder="0"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="textarea-maxLength" className={styles.label}>Max Length</label>
          <input
            id="textarea-maxLength"
            type="number"
            className={styles.input}
            value={textAreaConfig.maxLength || ''}
            onChange={(e) => onChange({ maxLength: e.target.value === '' ? undefined : Number(e.target.value) })}
            min={0}
            placeholder="No limit"
          />
        </div>
      </div>
    </div>
  );
}