/**
 * Select Config Panel
 */

import React, { useState } from 'react';
import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function SelectConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const selectConfig = config as any;
  const [optionsText, setOptionsText] = useState('');

  React.useEffect(() => {
    const opts = selectConfig.options || [];
    setOptionsText(opts.map((o: any) => `${o.value}|${o.label}`).join('\n'));
  }, [selectConfig.options]);

  const handleOptionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setOptionsText(text);
    const options = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line)
      .map((line) => {
        const parts = line.split('|');
        return { value: parts[0].trim(), label: parts[1]?.trim() || parts[0].trim() };
      });
    onChange({ options });
  };

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Options</h4>
        <div className={styles.field}>
          <label htmlFor="select-options" className={styles.label}>Options</label>
          <textarea
            id="select-options"
            className={`${styles.input} ${styles.textarea}`}
            value={optionsText}
            onChange={handleOptionsChange}
            rows={6}
            placeholder="value1|Label 1&#10;value2|Label 2&#10;value3|Label 3"
          />
          <p className={styles.help}>One option per line: value|Label</p>
        </div>
        <div className={styles.field}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={selectConfig.allowCustom}
              onChange={(e) => onChange({ allowCustom: e.target.checked })}
            />
            <span className={styles.checkboxText}>Allow custom values (for multiselect)</span>
          </label>
        </div>
        <div className={styles.field}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={selectConfig.searchable}
              onChange={(e) => onChange({ searchable: e.target.checked })}
            />
            <span className={styles.checkboxText}>Searchable</span>
          </label>
        </div>
      </div>
    </div>
  );
}