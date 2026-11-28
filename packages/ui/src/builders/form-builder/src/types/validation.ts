/**
 * Validation types and schemas
 */

import type { FieldConfig, ValidationRule } from './field';

export interface ValidationSchema {
  [fieldName: string]: ValidationRule[];
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export interface FieldValidationResult {
  isValid: boolean;
  error?: string;
}

export type ValidatorFunction = (value: unknown, config: FieldConfig) => string | null;

export const builtInValidators: Record<string, ValidatorFunction> = {
  required: (value, config) => {
    if (!config.required) return null;
    if (value === undefined || value === null || value === '') {
      return 'This field is required';
    }
    if (Array.isArray(value) && value.length === 0) {
      return 'At least one option is required';
    }
    return null;
  },

  minLength: (value, config) => {
    const rule = config.validation?.find((v) => v.type === 'minLength');
    if (!rule || typeof value !== 'string') return null;
    if (value.length < (rule.value as number)) {
      return rule.message || `Minimum length is ${rule.value} characters`;
    }
    return null;
  },

  maxLength: (value, config) => {
    const rule = config.validation?.find((v) => v.type === 'maxLength');
    if (!rule || typeof value !== 'string') return null;
    if (value.length > (rule.value as number)) {
      return rule.message || `Maximum length is ${rule.value} characters`;
    }
    return null;
  },

  pattern: (value, config) => {
    const rule = config.validation?.find((v) => v.type === 'pattern');
    if (!rule || typeof value !== 'string') return null;
    const regex = rule.value instanceof RegExp ? rule.value : new RegExp(rule.value as string);
    if (!regex.test(value)) {
      return rule.message || 'Invalid format';
    }
    return null;
  },

  min: (value, config) => {
    const rule = config.validation?.find((v) => v.type === 'min');
    if (!rule || typeof value !== 'number') return null;
    if (value < (rule.value as number)) {
      return rule.message || `Minimum value is ${rule.value}`;
    }
    return null;
  },

  max: (value, config) => {
    const rule = config.validation?.find((v) => v.type === 'max');
    if (!rule || typeof value !== 'number') return null;
    if (value > (rule.value as number)) {
      return rule.message || `Maximum value is ${rule.value}`;
    }
    return null;
  },

  custom: (value, config) => {
    const rule = config.validation?.find((v) => v.type === 'custom');
    if (!rule || typeof rule.value !== 'function') return null;
    return (rule.value as (value: unknown) => string | null)(value);
  },
};

export function validateField(value: unknown, config: FieldConfig): string | null {
  for (const validator of Object.values(builtInValidators)) {
    const error = validator(value, config);
    if (error) return error;
  }
  return null;
}

export function validateForm(values: Record<string, unknown>, schema: FieldConfig[]): ValidationResult {
  const errors: Record<string, string> = {};

  for (const field of schema) {
    const value = values[field.name];
    const error = validateField(value, field);
    if (error) {
      errors[field.name] = error;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateStep(
  values: Record<string, unknown>,
  steps: { id: string; fields: FieldConfig[] }[],
  stepIndex: number
): ValidationResult {
  const step = steps[stepIndex];
  if (!step) return { isValid: true, errors: {} };
  return validateForm(values, step.fields);
}