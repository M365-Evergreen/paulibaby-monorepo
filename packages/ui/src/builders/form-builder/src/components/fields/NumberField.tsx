/**
 * Number Field Component
 */

import React from 'react';
import type { NumberFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './NumberField.module.css';

export function NumberField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const numberConfig = config as NumberFieldConfig;
  const fieldId = id || config.id;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled && !readOnly) {
      const val = e.target.value === '' ? '' : Number(e.target.value);
      onChange(val);
    }
  };

  const handleBlur = (_e: React.FocusEvent<HTMLInputElement>) => {
    // Could trigger validation on blur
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
      <div className={styles.wrapper}>
        <input
          id={fieldId}
          type="number"
          className={styles.input}
          value={value === '' || value === null || value === undefined ? '' : String(value)}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={config.placeholder}
          disabled={disabled || readOnly}
          readOnly={readOnly}
          required={config.required}
          min={numberConfig.min}
          max={numberConfig.max}
          step={numberConfig.step || 'any'}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
        />
        {(numberConfig.min !== undefined || numberConfig.max !== undefined) && (
          <div className={styles.hint}>
            {numberConfig.min !== undefined && numberConfig.max !== undefined && (
              <>Between {numberConfig.min} and {numberConfig.max}</>
            )}
            {numberConfig.min !== undefined && numberConfig.max === undefined && (
              <>Minimum: {numberConfig.min}</>
            )}
            {numberConfig.min === undefined && numberConfig.max !== undefined && (
              <>Maximum: {numberConfig.max}</>
            )}
          </div>
        )}
      </div>
    </BaseField>
  );
}