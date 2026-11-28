/**
 * @paulibaby/form-builder - Main Entry Point
 *
 * A custom drag-and-drop form builder component for React with TypeScript
 */

// Register built-in field types (side effect)
import './components/fields/registerFields';

// Main Component
export { FormBuilder } from './components/FormBuilder';

// Context & Hooks
export { FormBuilderProvider, useFormBuilder } from './context/FormBuilderContext';
export {
  useFormBuilderState,
  useFormBuilderSchema,
  useFormBuilderActions,
  useSelectedField,
  useActiveStep,
  useFormValues,
  useFormErrors,
  useIsPreviewMode,
  useCurrentStepIndex,
} from './context/FormBuilderContext';

// Types
export type {
  // Field types
  FieldType,
  FieldCategory,
  FieldConfig,
  BaseFieldConfig,
  TextFieldConfig,
  TextAreaFieldConfig,
  NumberFieldConfig,
  SelectFieldConfig,
  CheckboxFieldConfig,
  RadioFieldConfig,
  DateFieldConfig,
  FileUploadFieldConfig,
  RichTextFieldConfig,
  SignatureFieldConfig,
  RatingFieldConfig,
  FieldTypeDefinition,
  FieldComponentProps,
  FieldConfigPanelProps,
  ValidationRule,
  ConditionalLogic,
  ConditionalCondition,

  // Form types
  FormStep,
  FormSettings,
  FormSchema,
  FormValues,
  FormErrors,
  FormTouched,
  FormState,
  UseFormBuilderReturn,
  FormBuilderActions,

  // Validation types
  ValidationSchema,
  ValidationResult,
  FieldValidationResult,
  ValidatorFunction,

  // Props
  FormBuilderProps,
} from './types';

// Utilities
export { fieldRegistry, registerFieldType, getFieldType, getAllFieldTypes, getFieldTypesByCategory } from './utils/fieldRegistry';
export { validateField, validateForm, validateStep } from './utils/validation';
export { schemaToJsonSchema, jsonSchemaToSchema, exportSchemaAsJson, importSchemaFromJson } from './utils/jsonSchema';
export { generateId, generateFieldId, generateStepId, generateFormId } from './utils/id';

// Styles
export { /* CSS Variables */ } from './styles/variables.css';
export { /* Global Styles */ } from './styles/globals.css';