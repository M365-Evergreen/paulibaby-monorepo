/**
 * Validation utilities
 */

import type { FieldConfig, ValidationRule, ValidationResult, FieldValidationResult } from '../types';

export const validators = {
  required: (value: unknown): boolean => {
    if (value === undefined || value === null || value === '') return false;
    if (Array.isArray(value) && value.length === 0) return false;
    return true;
  },

  minLength: (value: unknown, min: number): boolean => {
    if (typeof value !== 'string') return true;
    return value.length >= min;
  },

  maxLength: (value: unknown, max: number): boolean => {
    if (typeof value !== 'string') return true;
    return value.length <= max;
  },

  pattern: (value: unknown, pattern: string | RegExp): boolean => {
    if (typeof value !== 'string') return true;
    const regex = pattern instanceof RegExp ? pattern : new RegExp(pattern);
    return regex.test(value);
  },

  min: (value: unknown, min: number): boolean => {
    if (typeof value !== 'number') return true;
    return value >= min;
  },

  max: (value: unknown, max: number): boolean => {
    if (typeof value !== 'number') return true;
    return value <= max;
  },

  email: (value: unknown): boolean => {
    if (typeof value !== 'string') return true;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  },

  url: (value: unknown): boolean => {
    if (typeof value !== 'string') return true;
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  fileSize: (files: FileList | File[], maxSizeMB: number): boolean => {
    const fileArray = files instanceof FileList ? Array.from(files) : files;
    const maxBytes = maxSizeMB * 1024 * 1024;
    return fileArray.every((file) => file.size <= maxBytes);
  },

  fileType: (files: FileList | File[], acceptedTypes: string[]): boolean => {
    if (acceptedTypes.length === 0) return true;
    const fileArray = files instanceof FileList ? Array.from(files) : files;
    return fileArray.every((file) =>
      acceptedTypes.some((type) => {
        if (type.endsWith('/*')) {
          return file.type.startsWith(type.slice(0, -1));
        }
        return file.type === type || file.name.endsWith(type);
      })
    );
  },
};

/**
 * Validate a single field value against its config
 */
export function validateField(value: unknown, config: FieldConfig): FieldValidationResult {
  const rules = config.validation || [];

  for (const rule of rules) {
    let isValid = true;

    switch (rule.type) {
      case 'required':
        isValid = validators.required(value);
        break;
      case 'minLength':
        isValid = validators.minLength(value, rule.value as number);
        break;
      case 'maxLength':
        isValid = validators.maxLength(value, rule.value as number);
        break;
      case 'pattern':
        isValid = validators.pattern(value, rule.value as string | RegExp);
        break;
      case 'min':
        isValid = validators.min(value, rule.value as number);
        break;
      case 'max':
        isValid = validators.max(value, rule.value as number);
        break;
      case 'custom':
        if (typeof rule.value === 'function') {
          isValid = (rule.value as (val: unknown) => boolean)(value);
        }
        break;
    }

    if (!isValid) {
      return { isValid: false, error: rule.message };
    }
  }

  return { isValid: true };
}

/**
 * Validate all fields in a form schema
 */
export function validateForm(
  values: Record<string, unknown>,
  fields: FieldConfig[]
): ValidationResult {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const value = values[field.name];
    const result = validateField(value, field);
    if (!result.isValid && result.error) {
      errors[field.name] = result.error;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validate a single step
 */
export function validateStep(
  values: Record<string, unknown>,
  fields: FieldConfig[]
): ValidationResult {
  return validateForm(values, fields);
}

/**
 * Get validation rules for a field type
 */
export function getDefaultValidationRules(type: FieldConfig['type']): ValidationRule[] {
  switch (type) {
    case 'email':
      return [
        { type: 'pattern', value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email format' },
      ];
    case 'url':
      return [
        { type: 'pattern', value: /^https?:\/\/.+/, message: 'Invalid URL format' },
      ];
    case 'number':
      return [];
    case 'file':
      return [];
    default:
      return [];
  }
}