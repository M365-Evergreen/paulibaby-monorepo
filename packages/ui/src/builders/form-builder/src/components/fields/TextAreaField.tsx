/**
 * TextArea Field Component
 */

import React from 'react';
import type { TextAreaFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './TextAreaField.module.css';

export function TextAreaField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const textAreaConfig = config as TextAreaFieldConfig;
  const fieldId = id || config.id;

  const handleChange = (_e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!disabled && !readOnly) {
      onChange((_e as React.ChangeEvent<HTMLTextAreaElement>).target.value);
    }
  };

  const handleBlur = (_e: React.FocusEvent<HTMLTextAreaElement>) => {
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
      <textarea
        id={fieldId}
        className={styles.textarea}
        value={value as string}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={config.placeholder}
        disabled={disabled || readOnly}
        readOnly={readOnly}
        required={config.required}
        minLength={textAreaConfig.minLength}
        maxLength={textAreaConfig.maxLength}
        rows={textAreaConfig.rows || 4}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
        spellCheck={true}
      />
      {(textAreaConfig.maxLength || config.validation?.some(v => v.type === 'maxLength')) && (
        <div className={styles.charCount}>
          {(value as string)?.length || 0}{' '}
          {textAreaConfig.maxLength ? `/ ${textAreaConfig.maxLength}` : ''}
        </div>
      )}
    </BaseField>
  );
}