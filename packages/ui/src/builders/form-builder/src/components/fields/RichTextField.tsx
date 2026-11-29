/**
 * Rich Text Field Component
 * Placeholder implementation - would integrate with TipTap or similar in production
 */

import type { FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './RichTextField.module.css';
import { Icon } from 'lucide-react';

export function RichTextField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const fieldId = id || config.id;

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!disabled && !readOnly) {
      onChange(e.target.value);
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
      <div className={styles.editorWrapper}>
        <div className={styles.toolbar} role="toolbar" aria-label="Text formatting">
          <button type="button" className={styles.toolbarButton} disabled={disabled || readOnly} title="Bold">
            <strong>B</strong>
          </button>
          <button type="button" className={styles.toolbarButton} disabled={disabled || readOnly} title="Italic">
            <em>I</em>
          </button>
          <button type="button" className={styles.toolbarButton} disabled={disabled || readOnly} title="Underline">
            <u>U</u>
          </button>
          <div className={styles.toolbarDivider} />
          <button type="button" className={styles.toolbarButton} disabled={disabled || readOnly} title="Link">
            <Icon name="Link" size={16} />
          </button>
          <button type="button" className={styles.toolbarButton} disabled={disabled || readOnly} title="Bullet list">
            • List
          </button>
          <button type="button" className={styles.toolbarButton} disabled={disabled || readOnly} title="Numbered list">
            1. List
          </button>
        </div>
        <textarea
          id={fieldId}
          className={`${styles.editor} ${disabled || readOnly ? styles.disabled : ''}`}
          value={value as string}
          onChange={handleChange}
          placeholder={config.placeholder}
          disabled={disabled || readOnly}
          readOnly={readOnly}
          required={config.required}
          rows={6}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
          spellCheck={true}
        />
        <p className={styles.note}>
          Rich text editor placeholder. In production, integrate with TipTap, Slate, or similar editor.
        </p>
      </div>
    </BaseField>
  );
}