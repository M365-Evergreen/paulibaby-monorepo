/**
 * Checkbox Field Component
 */

import React from 'react';
import type { CheckboxFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './CheckboxField.module.css';

export function CheckboxField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const checkboxConfig = config as CheckboxFieldConfig;
  const fieldId = id || config.id;
  const options = checkboxConfig.options || [{ value: 'true', label: config.label || 'Check me' }];
  const checkedValues = (value as string[]) || [];
  const isSingle = options.length === 1 && options[0].value === 'true';

  const handleChange = (optionValue: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;

    let newValues: string[];
    if (isSingle) {
      newValues = e.target.checked ? [optionValue] : [];
    } else {
      if (e.target.checked) {
        newValues = [...checkedValues, optionValue];
      } else {
        newValues = checkedValues.filter((v) => v !== optionValue);
      }
    }
    onChange(newValues);
  };

  if (isSingle) {
    return (
      <div className={styles.singleWrapper} data-field-id={config.id} data-field-type={config.type}>
        <label className={styles.singleLabel}>
          <input
            id={fieldId}
            type="checkbox"
            className={styles.input}
            checked={checkedValues.includes(options[0].value)}
            onChange={(e) => handleChange(options[0].value, e)}
            disabled={disabled || readOnly}
            required={config.required}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
          />
          <span className={styles.checkmark} />
          <span className={styles.labelText}>{config.label}</span>
        </label>
        {config.helpText && <div className={styles.helpText}>{config.helpText}</div>}
        {error && <div className={styles.errorText} role="alert">{error}</div>}
      </div>
    );
  }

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
      <fieldset className={styles.group} aria-invalid={error ? 'true' : 'false'}>
        {options.map((option) => (
          <label key={option.value} className={styles.optionLabel}>
            <input
              type="checkbox"
              className={styles.input}
              value={option.value}
              checked={checkedValues.includes(option.value)}
              onChange={(e) => handleChange(option.value, e)}
              disabled={disabled || readOnly}
              aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
            />
            <span className={styles.checkmark} />
            <span className={styles.labelText}>{option.label}</span>
          </label>
        ))}
      </fieldset>
    </BaseField>
  );
}