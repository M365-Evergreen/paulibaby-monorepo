/**
 * Number Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function NumberConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const numberConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Number Settings</h4>
        <div className={styles.field}>
          <label htmlFor="number-min" className={styles.label}>Minimum Value</label>
          <input
            id="number-min"
            type="number"
            className={styles.input}
            value={numberConfig.min !== undefined ? numberConfig.min : ''}
            onChange={(e) => onChange({ min: e.target.value === '' ? undefined : Number(e.target.value) })}
            step="any"
            placeholder="No minimum"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="number-max" className={styles.label}>Maximum Value</label>
          <input
            id="number-max"
            type="number"
            className={styles.input}
            value={numberConfig.max !== undefined ? numberConfig.max : ''}
            onChange={(e) => onChange({ max: e.target.value === '' ? undefined : Number(e.target.value) })}
            step="any"
            placeholder="No maximum"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="number-step" className={styles.label}>Step</label>
          <input
            id="number-step"
            type="text"
            className={styles.input}
            value={numberConfig.step !== undefined ? String(numberConfig.step) : 'any'}
            onChange={(e) => {
              const val = e.target.value;
              onChange({ step: val === 'any' || val === '' ? 'any' : Number(val) });
            }}
            placeholder="any"
          />
        </div>
      </div>
    </div>
  );
}