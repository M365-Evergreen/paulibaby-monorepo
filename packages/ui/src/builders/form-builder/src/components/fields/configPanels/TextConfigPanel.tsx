/**
 * Text Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function TextConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const textConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Text Settings</h4>
        <div className={styles.field}>
          <label htmlFor="text-minLength" className={styles.label}>Min Length</label>
          <input
            id="text-minLength"
            type="number"
            className={styles.input}
            value={textConfig.minLength || ''}
            onChange={(e) => onChange({ minLength: e.target.value === '' ? undefined : Number(e.target.value) })}
            min={0}
            placeholder="0"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="text-maxLength" className={styles.label}>Max Length</label>
          <input
            id="text-maxLength"
            type="number"
            className={styles.input}
            value={textConfig.maxLength || ''}
            onChange={(e) => onChange({ maxLength: e.target.value === '' ? undefined : Number(e.target.value) })}
            min={0}
            placeholder="No limit"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="text-pattern" className={styles.label}>Pattern (Regex)</label>
          <input
            id="text-pattern"
            type="text"
            className={styles.input}
            value={textConfig.pattern instanceof RegExp ? textConfig.pattern.source : (textConfig.pattern || '')}
            onChange={(e) => onChange({ pattern: e.target.value })}
            placeholder="e.g. ^[A-Z]{3}-\\d{4}$"
          />
        </div>
      </div>
    </div>
  );
}