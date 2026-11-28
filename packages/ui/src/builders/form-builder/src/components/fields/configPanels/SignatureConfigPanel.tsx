/**
 * Signature Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function SignatureConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const signatureConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Signature Settings</h4>
        <div className={styles.field}>
          <label htmlFor="signature-backgroundColor" className={styles.label}>Background Color</label>
          <input
            id="signature-backgroundColor"
            type="color"
            className={`${styles.input} ${styles.colorInput}`}
            value={signatureConfig.backgroundColor || '#ffffff'}
            onChange={(e) => onChange({ backgroundColor: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="signature-penColor" className={styles.label}>Pen Color</label>
          <input
            id="signature-penColor"
            type="color"
            className={`${styles.input} ${styles.colorInput}`}
            value={signatureConfig.penColor || '#000000'}
            onChange={(e) => onChange({ penColor: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="signature-penWidth" className={styles.label}>Pen Width</label>
          <input
            id="signature-penWidth"
            type="number"
            className={styles.input}
            value={signatureConfig.penWidth || 2}
            onChange={(e) => onChange({ penWidth: Number(e.target.value) || 2 })}
            min={1}
            max={20}
          />
        </div>
      </div>
    </div>
  );
}