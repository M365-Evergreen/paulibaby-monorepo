/**
 * Text Field Component
 */

import React from 'react';
import type { TextFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './TextField.module.css';

export function TextField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const textConfig = config as TextFieldConfig;
  const fieldId = id || config.id;

  const handleChange = (_e: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled && !readOnly) {
      onChange((_e as React.ChangeEvent<HTMLInputElement>).target.value);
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
      <input
        id={fieldId}
        type={textConfig.type}
        className={styles.input}
        value={value as string}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={config.placeholder}
        disabled={disabled || readOnly}
        readOnly={readOnly}
        required={config.required}
        minLength={textConfig.minLength}
        maxLength={textConfig.maxLength}
        pattern={textConfig.pattern}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
        autoComplete={textConfig.type === 'password' ? 'current-password' : textConfig.type}
        spellCheck={textConfig.type !== 'password'}
      />
    </BaseField>
  );
}