/**
 * Field Registration - Register all built-in field types
 * Import this file to register all field types with the registry
 */

import { registerFieldType } from '../../utils/fieldRegistry';
import type { FieldTypeDefinition, FieldConfig } from '../../types';
import { validateField, getDefaultValidationRules } from '../../utils/validation';

// Import all field components
import { TextField } from './TextField';
import { TextAreaField } from './TextAreaField';
import { NumberField } from './NumberField';
import { SelectField } from './SelectField';
import { CheckboxField } from './CheckboxField';
import { RadioField } from './RadioField';
import { DateField } from './DateField';
import { FileUploadField } from './FileUploadField';
import { RichTextField } from './RichTextField';
import { SignatureField } from './SignatureField';
import { RatingField } from './RatingField';

// Import config panel components
import { TextConfigPanel } from './configPanels/TextConfigPanel';
import { TextAreaConfigPanel } from './configPanels/TextAreaConfigPanel';
import { NumberConfigPanel } from './configPanels/NumberConfigPanel';
import { SelectConfigPanel } from './configPanels/SelectConfigPanel';
import { CheckboxConfigPanel } from './configPanels/CheckboxConfigPanel';
import { RadioConfigPanel } from './configPanels/RadioConfigPanel';
import { DateConfigPanel } from './configPanels/DateConfigPanel';
import { FileUploadConfigPanel } from './configPanels/FileUploadConfigPanel';
import { RichTextConfigPanel } from './configPanels/RichTextConfigPanel';
import { SignatureConfigPanel } from './configPanels/SignatureConfigPanel';
import { RatingConfigPanel } from './configPanels/RatingConfigPanel';

// Wrapper to convert FieldValidationResult to string | null
const validateFieldWrapper = (value: unknown, config: FieldConfig): string | null => {
  const result = validateField(value, config);
  return result.error || null;
};

// Field Icons (Lucide React)
import { Icon } from 'lucide-react';

const Icons = {
  text: <Icon name="Text" size={16} />,
  email: <Icon name="Mail" size={16} />,
  password: <Icon name="Lock" size={16} />,
  url: <Icon name="Link" size={16} />,
  tel: <Icon name="Phone" size={16} />,
  textarea: <Icon name="File" size={16} />,
  number: <Icon name="Number" size={16} />,
  select: <Icon name="Square" size={16} />,
  multiselect: <Icon name="Square" size={16} />,
  checkbox: <Icon name="Checkbox" size={16} />,
  radio: <Icon name="Radio" size={16} />,
  date: <Icon name="Calendar" size={16} />,
  datetime: <Icon name="Calendar" size={16} />,
  time: <Icon name="Clock" size={16} />,
  file: <Icon name="Paperclip" size={16} />,
  richtext: <Icon name="PenTool" size={16} />,
  signature: <Icon name="PenTool" size={16} />,
  rating: <Icon name="Star" size={16} />,
};

// Default configurations
const defaultTextConfig: Partial<FieldConfig> = {
  type: 'text',
  label: 'Text Field',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  placeholder: '',
  validation: [],
};

const defaultTextAreaConfig: Partial<FieldConfig> = {
  type: 'textarea',
  label: 'Text Area',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  placeholder: '',
  validation: [],
  rows: 4,
};

const defaultNumberConfig: Partial<FieldConfig> = {
  type: 'number',
  label: 'Number',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  placeholder: '',
  validation: [],
  step: 'any',
};

const defaultSelectConfig: Partial<FieldConfig> = {
  type: 'select',
  label: 'Select',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  placeholder: 'Select an option',
  validation: [],
  options: [],
};

const defaultCheckboxConfig: Partial<FieldConfig> = {
  type: 'checkbox',
  label: 'Checkbox',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  validation: [],
};

const defaultRadioConfig: Partial<FieldConfig> = {
  type: 'radio',
  label: 'Radio Group',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  validation: [],
  options: [],
  inline: false,
};

const defaultDateConfig: Partial<FieldConfig> = {
  type: 'date',
  label: 'Date',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  validation: [],
};

const defaultFileConfig: Partial<FieldConfig> = {
  type: 'file',
  label: 'File Upload',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  validation: [],
  accept: [],
  maxSize: 10,
  multiple: false,
};

const defaultRichTextConfig: Partial<FieldConfig> = {
  type: 'richtext',
  label: 'Rich Text',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  validation: [],
  toolbar: 'minimal',
};

const defaultSignatureConfig: Partial<FieldConfig> = {
  type: 'signature',
  label: 'Signature',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  validation: [],
  backgroundColor: '#ffffff',
  penColor: '#000000',
  penWidth: 2,
};

const defaultRatingConfig: Partial<FieldConfig> = {
  type: 'rating',
  label: 'Rating',
  name: '',
  required: false,
  disabled: false,
  hidden: false,
  validation: [],
  maxRating: 5,
  icon: 'star',
  allowHalf: false,
};

// Register all field types
const fieldTypes: FieldTypeDefinition[] = [
  // Text fields
  {
    type: 'text',
    label: 'Text',
    icon: Icons.text,
    category: 'basic',
    defaultConfig: defaultTextConfig,
    component: TextField,
    configPanel: TextConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'email',
    label: 'Email',
    icon: Icons.email,
    category: 'basic',
    defaultConfig: { ...defaultTextConfig, type: 'email', validation: getDefaultValidationRules('email') },
    component: TextField,
    configPanel: TextConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'password',
    label: 'Password',
    icon: Icons.password,
    category: 'basic',
    defaultConfig: { ...defaultTextConfig, type: 'password' },
    component: TextField,
    configPanel: TextConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'url',
    label: 'URL',
    icon: Icons.url,
    category: 'basic',
    defaultConfig: { ...defaultTextConfig, type: 'url', validation: getDefaultValidationRules('url') },
    component: TextField,
    configPanel: TextConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'tel',
    label: 'Phone',
    icon: Icons.tel,
    category: 'basic',
    defaultConfig: { ...defaultTextConfig, type: 'tel' },
    component: TextField,
    configPanel: TextConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'textarea',
    label: 'Text Area',
    icon: Icons.textarea,
    category: 'basic',
    defaultConfig: defaultTextAreaConfig,
    component: TextAreaField,
    configPanel: TextAreaConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'number',
    label: 'Number',
    icon: Icons.number,
    category: 'basic',
    defaultConfig: defaultNumberConfig,
    component: NumberField,
    configPanel: NumberConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => null,
  },
  {
    type: 'select',
    label: 'Select',
    icon: Icons.select,
    category: 'basic',
    defaultConfig: defaultSelectConfig,
    component: SelectField,
    configPanel: SelectConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'multiselect',
    label: 'Multi-Select',
    icon: Icons.multiselect,
    category: 'basic',
    defaultConfig: { ...defaultSelectConfig, type: 'multiselect' },
    component: SelectField,
    configPanel: SelectConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => [],
  },
  {
    type: 'checkbox',
    label: 'Checkbox',
    icon: Icons.checkbox,
    category: 'basic',
    defaultConfig: defaultCheckboxConfig,
    component: CheckboxField,
    configPanel: CheckboxConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => false,
  },
  {
    type: 'radio',
    label: 'Radio Group',
    icon: Icons.radio,
    category: 'basic',
    defaultConfig: defaultRadioConfig,
    component: RadioField,
    configPanel: RadioConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'date',
    label: 'Date',
    icon: Icons.date,
    category: 'advanced',
    defaultConfig: defaultDateConfig,
    component: DateField,
    configPanel: DateConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => null,
  },
  {
    type: 'datetime',
    label: 'Date & Time',
    icon: Icons.datetime,
    category: 'advanced',
    defaultConfig: { ...defaultDateConfig, type: 'datetime' },
    component: DateField,
    configPanel: DateConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => null,
  },
  {
    type: 'time',
    label: 'Time',
    icon: Icons.time,
    category: 'advanced',
    defaultConfig: { ...defaultDateConfig, type: 'time' },
    component: DateField,
    configPanel: DateConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => null,
  },
  {
    type: 'file',
    label: 'File Upload',
    icon: Icons.file,
    category: 'advanced',
    defaultConfig: defaultFileConfig,
    component: FileUploadField,
    configPanel: FileUploadConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => null,
  },
  {
    type: 'richtext',
    label: 'Rich Text',
    icon: Icons.richtext,
    category: 'advanced',
    defaultConfig: defaultRichTextConfig,
    component: RichTextField,
    configPanel: RichTextConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => '',
  },
  {
    type: 'signature',
    label: 'Signature',
    icon: Icons.signature,
    category: 'advanced',
    defaultConfig: defaultSignatureConfig,
    component: SignatureField,
    configPanel: SignatureConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => null,
  },
  {
    type: 'rating',
    label: 'Rating',
    icon: Icons.rating,
    category: 'advanced',
    defaultConfig: defaultRatingConfig,
    component: RatingField,
    configPanel: RatingConfigPanel,
    validate: validateFieldWrapper,
    getDefaultValue: () => 0,
  },
];

// Register all field types
fieldTypes.forEach(registerFieldType);

console.log('[FormBuilder] Registered', fieldTypes.length, 'field types');