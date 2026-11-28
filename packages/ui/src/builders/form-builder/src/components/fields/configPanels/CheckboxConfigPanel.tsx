/**
 * Checkbox Config Panel
 */

import React, { useState } from 'react';
import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function CheckboxConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const checkboxConfig = config as any;
  const [optionsText, setOptionsText] = useState('');

  React.useEffect(() => {
    const opts = checkboxConfig.options || [];
    if (opts.length > 1) {
      setOptionsText(opts.map((o: any) => `${o.value}|${o.label}`).join('\n'));
    }
  }, [checkboxConfig.options]);

  const hasMultipleOptions = checkboxConfig.options && checkboxConfig.options.length > 1;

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
        <h4 className={styles.sectionTitle}>Checkbox Settings</h4>
        {hasMultipleOptions && (
          <div className={styles.field}>
            <label htmlFor="checkbox-options" className={styles.label}>Options</label>
            <textarea
              id="checkbox-options"
              className={`${styles.input} ${styles.textarea}`}
              value={optionsText}
              onChange={handleOptionsChange}
              rows={6}
              placeholder="value1|Label 1&#10;value2|Label 2&#10;value3|Label 3"
            />
            <p className={styles.help}>One option per line: value|Label</p>
          </div>
        )}
        {!hasMultipleOptions && (
          <p className={styles.help}>
            Single checkbox - use label as the check text
          </p>
        )}
      </div>
    </div>
  );
}