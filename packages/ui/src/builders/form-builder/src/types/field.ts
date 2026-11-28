/**
 * Field type definitions for the form builder
 */

export type FieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'url'
  | 'tel'
  | 'textarea'
  | 'number'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'date'
  | 'datetime'
  | 'time'
  | 'file'
  | 'richtext'
  | 'signature'
  | 'rating';

export type FieldCategory = 'basic' | 'advanced' | 'layout';

export interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'min' | 'max' | 'custom';
  value?: string | number | RegExp;
  message: string;
}

export interface ConditionalLogic {
  action: 'show' | 'hide' | 'enable' | 'disable' | 'require' | 'unrequire';
  conditions: ConditionalCondition[];
}

export interface ConditionalCondition {
  fieldId: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'isEmpty' | 'isNotEmpty';
  value?: string | string[];
}

export interface BaseFieldConfig {
  id: string;
  type: FieldType;
  label: string;
  name: string;
  required: boolean;
  disabled: boolean;
  hidden: boolean;
  placeholder?: string;
  defaultValue?: unknown;
  helpText?: string;
  validation?: ValidationRule[];
  conditionalLogic?: ConditionalLogic;
}

export interface TextFieldConfig extends BaseFieldConfig {
  type: 'text' | 'email' | 'password' | 'url' | 'tel';
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export interface TextAreaFieldConfig extends BaseFieldConfig {
  type: 'textarea';
  minLength?: number;
  maxLength?: number;
  rows?: number;
}

export interface NumberFieldConfig extends BaseFieldConfig {
  type: 'number';
  min?: number;
  max?: number;
  step?: number | 'any';
}

export interface SelectFieldConfig extends BaseFieldConfig {
  type: 'select' | 'multiselect';
  options: { value: string; label: string }[];
  allowCustom?: boolean;
  searchable?: boolean;
}

export interface CheckboxFieldConfig extends BaseFieldConfig {
  type: 'checkbox';
  options?: { value: string; label: string }[];
}

export interface RadioFieldConfig extends BaseFieldConfig {
  type: 'radio';
  options: { value: string; label: string }[];
  inline?: boolean;
}

export interface DateFieldConfig extends BaseFieldConfig {
  type: 'date' | 'datetime' | 'time';
  min?: string;
  max?: string;
  format?: string;
}

export interface FileUploadFieldConfig extends BaseFieldConfig {
  type: 'file';
  accept?: string[];
  maxSize?: number; // in MB
  multiple?: boolean;
  maxFiles?: number;
}

export interface RichTextFieldConfig extends BaseFieldConfig {
  type: 'richtext';
  toolbar?: 'full' | 'minimal';
  maxLength?: number;
}

export interface SignatureFieldConfig extends BaseFieldConfig {
  type: 'signature';
  backgroundColor?: string;
  penColor?: string;
  penWidth?: number;
}

export interface RatingFieldConfig extends BaseFieldConfig {
  type: 'rating';
  maxRating: number;
  icon?: 'star' | 'heart' | 'thumb';
  allowHalf?: boolean;
}

export type FieldConfig =
  | TextFieldConfig
  | TextAreaFieldConfig
  | NumberFieldConfig
  | SelectFieldConfig
  | CheckboxFieldConfig
  | RadioFieldConfig
  | DateFieldConfig
  | FileUploadFieldConfig
  | RichTextFieldConfig
  | SignatureFieldConfig
  | RatingFieldConfig;

export interface FieldTypeDefinition {
  type: FieldType;
  label: string;
  icon: React.ReactNode;
  category: FieldCategory;
  defaultConfig: Partial<FieldConfig>;
  component: React.FC<FieldComponentProps>;
  configPanel: React.FC<FieldConfigPanelProps>;
  validate: (value: unknown, config: FieldConfig) => string | null;
  getDefaultValue: (config: FieldConfig) => unknown;
}

export interface FieldComponentProps {
  config: FieldConfig;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  id?: string;
}

export interface FieldConfigPanelProps {
  config: FieldConfig;
  onChange: (updates: Partial<FieldConfig>) => void;
  registry: Map<FieldType, FieldTypeDefinition>;
}