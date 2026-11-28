/**
 * Rich Text Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function RichTextConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const richTextConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Rich Text Settings</h4>
        <div className={styles.field}>
          <label htmlFor="richtext-toolbar" className={styles.label}>Toolbar</label>
          <select
            id="richtext-toolbar"
            className={styles.select}
            value={richTextConfig.toolbar || 'minimal'}
            onChange={(e) => onChange({ toolbar: e.target.value as 'full' | 'minimal' })}
          >
            <option value="minimal">Minimal (Bold, Italic, Underline)</option>
            <option value="full">Full (All formatting options)</option>
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="richtext-maxLength" className={styles.label}>Max Length</label>
          <input
            id="richtext-maxLength"
            type="number"
            className={styles.input}
            value={richTextConfig.maxLength || ''}
            onChange={(e) => onChange({ maxLength: e.target.value === '' ? undefined : Number(e.target.value) })}
            min={0}
            placeholder="No limit"
          />
        </div>
      </div>
    </div>
  );
}