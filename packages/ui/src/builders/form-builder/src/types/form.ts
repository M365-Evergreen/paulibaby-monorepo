/**
 * Form schema and step definitions
 */

import type { FieldConfig } from './field';

export interface FormStep {
  id: string;
  title: string;
  description?: string;
  fields: FieldConfig[];
}

export interface FormSettings {
  submitButtonText: string;
  showProgressBar: boolean;
  allowDraftSave: boolean;
  theme?: 'light' | 'dark' | 'system';
}

export interface FormSchema {
  id: string;
  title: string;
  description?: string;
  steps: FormStep[];
  settings: FormSettings;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface FormValues {
  [fieldName: string]: unknown;
}

export interface FormErrors {
  [fieldName: string]: string;
}

export interface FormTouched {
  [fieldName: string]: boolean;
}

export interface FormState {
  values: FormValues;
  errors: FormErrors;
  touched: FormTouched;
  isSubmitting: boolean;
  isValid: boolean;
  currentStep: number;
}

export interface UseFormBuilderReturn {
  schema: FormSchema;
  state: FormState;
  actions: FormBuilderActions;
  exportSchema: () => FormSchema;
  importSchema: (schema: FormSchema) => void;
  resetForm: () => void;
  validateStep: (stepIndex: number) => boolean;
  validateAll: () => boolean;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
}

export interface FormBuilderActions {
  setFieldValue: (name: string, value: unknown) => void;
  setFieldError: (name: string, error: string) => void;
  setFieldTouched: (name: string, touched: boolean) => void;
  setValues: (values: FormValues) => void;
  setErrors: (errors: FormErrors) => void;
  reset: () => void;
}

export interface FormBuilderProps {
  initialSchema?: FormSchema;
  onChange?: (schema: FormSchema) => void;
  onSave?: (schema: FormSchema) => void;
  className?: string;
  style?: React.CSSProperties;
}