/**
 * Base Field Component - Common wrapper for all field types
 */

import React from 'react';
import type { FieldComponentProps } from '../../types';
import styles from './BaseField.module.css';

interface BaseFieldProps {
  config: FieldComponentProps['config'];
  value: FieldComponentProps['value'];
  onChange: FieldComponentProps['onChange'];
  error?: React.ReactNode;
  disabled?: FieldComponentProps['disabled'];
  readOnly?: FieldComponentProps['readOnly'];
  id?: FieldComponentProps['id'];
  children: React.ReactNode;
  label?: React.ReactNode;
  helpText?: React.ReactNode;
  required?: boolean;
}

export function BaseField({
  config,
  value: _value,
  onChange: _onChange,
  error,
  disabled,
  readOnly,
  id,
  children,
  label,
  helpText,
  required,
}: BaseFieldProps) {
  const fieldId = id || config.id;
  const errorId = error ? `${fieldId}-error` : undefined;
  const helpId = helpText ? `${fieldId}-help` : undefined;

  return (
    <div className={styles.fieldWrapper} data-field-id={config.id} data-field-type={config.type}>
      <div className={styles.fieldContainer}>
        {label && (
          <label htmlFor={fieldId} className={styles.label}>
            {label}
            {required && <span className={styles.required} aria-hidden="true">*</span>}
          </label>
        )}

        <div
          className={`${styles.fieldInput} ${error ? styles.hasError : ''} ${disabled ? styles.disabled : ''} ${readOnly ? styles.readOnly : ''}`}
        >
          {children}
        </div>

        {helpText && (
          <div id={helpId} className={styles.helpText}>
            {helpText}
          </div>
        )}

        {error && (
          <div id={errorId} className={styles.errorText} role="alert" aria-live="polite">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

// Export a simpler version for fields that don't need the full wrapper
export function SimpleField({
  config,
  value: _value,
  onChange: _onChange,
  error,
  disabled,
  readOnly,
  id: _id,
  children,
}: FieldComponentProps & { children: React.ReactNode }) {
  return (
    <div className={styles.fieldWrapper} data-field-id={config.id} data-field-type={config.type}>
      <div
        className={`${styles.fieldInput} ${error ? styles.hasError : ''} ${disabled ? styles.disabled : ''} ${readOnly ? styles.readOnly : ''}`}
      >
        {children}
      </div>
      {error && <div className={styles.errorText} role="alert">{error}</div>}
    </div>
  );
}