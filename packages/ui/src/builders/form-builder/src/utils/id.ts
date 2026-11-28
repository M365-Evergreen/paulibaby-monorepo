/**
 * ID generation utilities
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a unique ID
 */
export function generateId(): string {
  return uuidv4();
}

/**
 * Generate a field ID with prefix
 */
export function generateFieldId(prefix = 'field'): string {
  return `${prefix}_${generateId().slice(0, 8)}`;
}

/**
 * Generate a step ID with prefix
 */
export function generateStepId(prefix = 'step'): string {
  return `${prefix}_${generateId().slice(0, 8)}`;
}

/**
 * Generate a form ID with prefix
 */
export function generateFormId(prefix = 'form'): string {
  return `${prefix}_${generateId().slice(0, 8)}`;
}

/**
 * Create a deterministic ID from a string (for testing)
 */
export function createIdFromString(str: string, prefix = ''): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `${prefix}${Math.abs(hash).toString(36)}`;
}