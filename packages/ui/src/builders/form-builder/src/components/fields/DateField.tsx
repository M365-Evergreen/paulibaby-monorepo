/**
 * Date Field Component
 */

import React from 'react';
import type { DateFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './DateField.module.css';

export function DateField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const dateConfig = config as DateFieldConfig;
  const fieldId = id || config.id;

  const inputType = dateConfig.type === 'datetime' ? 'datetime-local' : dateConfig.type;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled && !readOnly) {
      onChange(e.target.value || null);
    }
  };

  const formatValue = (val: unknown): string => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    if (val instanceof Date) {
      if (dateConfig.type === 'date') return val.toISOString().split('T')[0];
      if (dateConfig.type === 'time') return val.toTimeString().slice(0, 5);
      return val.toISOString().slice(0, 16);
    }
    return String(val);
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
      <input
        id={fieldId}
        type={inputType}
        className={styles.input}
        value={formatValue(value)}
        onChange={handleChange}
        min={dateConfig.min}
        max={dateConfig.max}
        step={dateConfig.type === 'time' ? 60 : undefined}
        disabled={disabled || readOnly}
        readOnly={readOnly}
        required={config.required}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
      />
    </BaseField>
  );
}