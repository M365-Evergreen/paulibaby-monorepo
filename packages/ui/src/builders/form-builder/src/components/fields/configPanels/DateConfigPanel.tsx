/**
 * Date Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function DateConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const dateConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Date Settings</h4>
        <div className={styles.field}>
          <label htmlFor="date-min" className={styles.label}>
            Minimum {dateConfig.type === 'time' ? 'Time' : 'Date'}
          </label>
          <input
            id="date-min"
            type={dateConfig.type === 'time' ? 'time' : 'date'}
            className={styles.input}
            value={dateConfig.min || ''}
            onChange={(e) => onChange({ min: e.target.value || undefined })}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="date-max" className={styles.label}>
            Maximum {dateConfig.type === 'time' ? 'Time' : 'Date'}
          </label>
          <input
            id="date-max"
            type={dateConfig.type === 'time' ? 'time' : 'date'}
            className={styles.input}
            value={dateConfig.max || ''}
            onChange={(e) => onChange({ max: e.target.value || undefined })}
          />
        </div>
      </div>
    </div>
  );
}