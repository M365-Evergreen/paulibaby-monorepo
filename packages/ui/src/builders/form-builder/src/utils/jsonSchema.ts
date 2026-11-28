/**
 * JSON Schema conversion utilities
 */

import type { FormSchema, FieldConfig, FieldType } from '../types';

interface JSONSchema {
  type: 'object';
  title?: string;
  description?: string;
  properties: Record<string, JSONSchemaProperty>;
  required: string[];
  additionalProperties: boolean;
}

interface JSONSchemaProperty {
  type: string;
  title?: string;
  description?: string;
  default?: unknown;
  enum?: string[];
  format?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  items?: JSONSchemaProperty;
  properties?: Record<string, JSONSchemaProperty>;
  required?: string[];
}

/**
 * Convert FieldConfig to JSON Schema property
 */
function fieldToJSONSchema(field: FieldConfig): JSONSchemaProperty {
  const base: JSONSchemaProperty = {
    type: 'string',
    title: field.label,
    description: field.helpText,
    default: field.defaultValue,
  };

  if (field.validation) {
    for (const rule of field.validation) {
      switch (rule.type) {
        case 'minLength':
          base.minLength = rule.value as number;
          break;
        case 'maxLength':
          base.maxLength = rule.value as number;
          break;
        case 'pattern':
          base.pattern = rule.value instanceof RegExp ? rule.value.source : (rule.value as string);
          break;
        case 'min':
          base.minimum = rule.value as number;
          break;
        case 'max':
          base.maximum = rule.value as number;
          break;
      }
    }
  }

  switch (field.type) {
    case 'text':
    case 'email':
    case 'password':
    case 'url':
    case 'tel':
      base.type = 'string';
      if (field.type === 'email') base.format = 'email';
      if (field.type === 'url') base.format = 'uri';
      break;

    case 'textarea':
      base.type = 'string';
      break;

    case 'number':
      base.type = 'number';
      break;

    case 'select':
      base.type = 'string';
      if (field.options) {
        base.enum = field.options.map((o) => o.value);
      }
      break;

    case 'multiselect':
      base.type = 'array';
      base.items = { type: 'string' };
      if (field.options) {
        base.items.enum = field.options.map((o) => o.value);
      }
      break;

    case 'checkbox':
      base.type = 'boolean';
      break;

    case 'radio':
      base.type = 'string';
      if (field.options) {
        base.enum = field.options.map((o) => o.value);
      }
      break;

    case 'date':
      base.type = 'string';
      base.format = 'date';
      break;

    case 'datetime':
      base.type = 'string';
      base.format = 'date-time';
      break;

    case 'time':
      base.type = 'string';
      base.format = 'time';
      break;

    case 'file':
      base.type = 'string';
      base.format = 'binary';
      break;

    case 'richtext':
      base.type = 'string';
      break;

    case 'signature':
      base.type = 'string';
      base.format = 'binary';
      break;

    case 'rating':
      base.type = 'integer';
      base.minimum = 0;
      base.maximum = (field as any).maxRating || 5;
      break;
  }

  return base;
}

/**
 * Convert FormSchema to JSON Schema
 */
export function schemaToJsonSchema(schema: FormSchema): JSONSchema {
  const properties: Record<string, JSONSchemaProperty> = {};
  const required: string[] = [];

  // Flatten all fields from all steps
  for (const step of schema.steps) {
    for (const field of step.fields) {
      properties[field.name] = fieldToJSONSchema(field);
      if (field.required) {
        required.push(field.name);
      }
    }
  }

  return {
    type: 'object',
    title: schema.title,
    description: schema.description,
    properties,
    required,
    additionalProperties: false,
  };
}

/**
 * Convert JSON Schema to FormSchema (basic conversion)
 */
export function jsonSchemaToSchema(jsonSchema: JSONSchema, title = 'Imported Form'): FormSchema {
  const now = new Date().toISOString();
  const fields: FieldConfig[] = [];

  for (const [name, prop] of Object.entries(jsonSchema.properties)) {
    const isRequired = jsonSchema.required?.includes(name) || false;
    let type: FieldType = 'text';
    // Use a more permissive type for field config to allow dynamic properties
    const fieldConfig: Record<string, unknown> = {};

    // Determine field type from JSON Schema
    if (prop.type === 'number' || prop.type === 'integer') {
      type = 'number';
      if (prop.minimum !== undefined) fieldConfig.min = prop.minimum;
      if (prop.maximum !== undefined) fieldConfig.max = prop.maximum;
    } else if (prop.type === 'boolean') {
      type = 'checkbox';
    } else if (prop.type === 'array') {
      type = 'multiselect';
      if (prop.items?.enum) {
        fieldConfig.options = prop.items.enum.map((v) => ({ value: v, label: v }));
      }
    } else if (prop.enum) {
      type = 'select';
      fieldConfig.options = prop.enum.map((v) => ({ value: v, label: v }));
    } else if (prop.format === 'email') {
      type = 'email';
    } else if (prop.format === 'uri') {
      type = 'url';
    } else if (prop.format === 'date') {
      type = 'date';
    } else if (prop.format === 'date-time') {
      type = 'datetime';
    } else if (prop.format === 'time') {
      type = 'time';
    } else if (prop.format === 'binary') {
      type = 'file';
    } else {
      type = 'text';
    }

    if (prop.minLength !== undefined) fieldConfig.minLength = prop.minLength;
    if (prop.maxLength !== undefined) fieldConfig.maxLength = prop.maxLength;
    if (prop.pattern !== undefined) fieldConfig.pattern = prop.pattern;

    fields.push({
      id: `field_${name}`,
      type,
      label: prop.title || name,
      name,
      required: isRequired,
      disabled: false,
      hidden: false,
      placeholder: '',
      defaultValue: prop.default,
      helpText: prop.description,
      validation: [],
      ...fieldConfig,
    } as FieldConfig);
  }

  return {
    id: `form_${Date.now()}`,
    title,
    description: jsonSchema.description,
    steps: [
      {
        id: 'step_1',
        title: 'Step 1',
        fields,
      },
    ],
    settings: {
      submitButtonText: 'Submit',
      showProgressBar: true,
      allowDraftSave: false,
    },
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Export schema as JSON string
 */
export function exportSchemaAsJson(schema: FormSchema, pretty = true): string {
  const jsonSchema = schemaToJsonSchema(schema);
  return JSON.stringify(jsonSchema, null, pretty ? 2 : 0);
}

/**
 * Import schema from JSON string
 */
export function importSchemaFromJson(jsonString: string, title?: string): FormSchema {
  const jsonSchema = JSON.parse(jsonString) as JSONSchema;
  return jsonSchemaToSchema(jsonSchema, title);
}