/**
 * Select Field Component
 */

import React from 'react';
import type { SelectFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './SelectField.module.css';

export function SelectField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const selectConfig = config as SelectFieldConfig;
  const fieldId = id || config.id;
  const isMulti = selectConfig.type === 'multiselect';

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!disabled && !readOnly) {
      if (isMulti) {
        const selected = Array.from(e.target.selectedOptions).map((opt) => opt.value);
        onChange(selected);
      } else {
        onChange(e.target.value);
      }
    }
  };

  return (
    <BaseField
      config={config}
      value={value}
      onChange={onChange}
      error={error}
      disabled={disabled}
      readOnly={readOnly}
      id={id}
      label={config.label}
      helpText={config.helpText}
      required={config.required}
    >
      <select
        id={fieldId}
        className={styles.select}
        value={isMulti ? (value as string[]) || [] : (value as string) || ''}
        onChange={handleChange}
        disabled={disabled || readOnly}
        required={config.required}
        multiple={isMulti}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
      >
        {config.placeholder && !isMulti && (
          <option value="" disabled>
            {config.placeholder}
          </option>
        )}
        {selectConfig.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {isMulti && (
        <div className={styles.multiHint}>
          Hold Ctrl/Cmd to select multiple
        </div>
      )}
    </BaseField>
  );
}