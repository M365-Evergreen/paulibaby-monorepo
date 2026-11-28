/**
 * Radio Field Component
 */

import type { RadioFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './RadioField.module.css';

export function RadioField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const radioConfig = config as RadioFieldConfig;
  const fieldId = id || config.id;
  const selectedValue = value as string;

  const handleChange = (optionValue: string) => {
    if (!disabled && !readOnly) {
      onChange(optionValue);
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
      <fieldset className={`${styles.group} ${radioConfig.inline ? styles.inline : ''}`} aria-invalid={error ? 'true' : 'false'}>
        {radioConfig.options.map((option) => (
          <label key={option.value} className={styles.optionLabel}>
            <input
              type="radio"
              className={styles.input}
              name={fieldId}
              value={option.value}
              checked={selectedValue === option.value}
              onChange={() => handleChange(option.value)}
              disabled={disabled || readOnly}
              required={config.required}
              aria-describedby={error ? `${fieldId}-error` : config.helpText ? `${fieldId}-help` : undefined}
            />
            <span className={styles.radioMark} />
            <span className={styles.labelText}>{option.label}</span>
          </label>
        ))}
      </fieldset>
    </BaseField>
  );
}