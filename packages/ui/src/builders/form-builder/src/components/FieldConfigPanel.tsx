/**
 * Field Config Panel - Configuration sidebar for selected field
 */

import React, { useState, useMemo } from 'react';
import { useSelectedField, useFormBuilder } from '../context';
import { getFieldType } from '../utils';
import type { FieldConfig } from '../types';
import styles from './FieldConfigPanel.module.css';
import { Icon } from 'lucide-react';

interface ConfigTab {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const TABS: ConfigTab[] = [
  { id: 'general', label: 'General', icon: <Icon name="Gear" size={16} /> },
  { id: 'validation', label: 'Validation', icon: <Icon name="Check" size={16} /> },
  { id: 'conditional', label: 'Logic', icon: <Icon name="Link2" size={16} /> },
  { id: 'advanced', label: 'Advanced', icon: <Icon name="Scissors" size={16} /> },
];

export function FieldConfigPanel() {
  const { updateField, selectField } = useFormBuilder();
  const selectedField = useSelectedField();
  const [activeTab, setActiveTab] = useState('general');

  const definition = selectedField ? getFieldType(selectedField.type) : undefined;

  // General tab fields
  const generalFields = useMemo(() => {
    if (!selectedField) return [];
    return [
    {
      name: 'label',
      label: 'Label',
      type: 'text' as const,
      value: selectedField.label,
      placeholder: 'Enter field label',
      required: true,
    },
    {
      name: 'name',
      label: 'Field Name',
      type: 'text' as const,
      value: selectedField.name,
      placeholder: 'field_name',
      helpText: 'Used as the key in form data. Must be unique.',
    },
    {
      name: 'placeholder',
      label: 'Placeholder',
      type: 'text' as const,
      value: selectedField.placeholder || '',
      placeholder: 'Enter placeholder text',
    },
    {
      name: 'helpText',
      label: 'Help Text',
      type: 'textarea' as const,
      value: selectedField.helpText || '',
      placeholder: 'Additional guidance for users',
      rows: 3,
    },
    {
      name: 'defaultValue',
      label: 'Default Value',
      type: 'text' as const,
      value: String(selectedField.defaultValue || ''),
      placeholder: 'Default value',
    },
    {
      name: 'required',
      label: 'Required',
      type: 'checkbox' as const,
      checked: selectedField.required,
    },
    {
      name: 'disabled',
      label: 'Disabled',
      type: 'checkbox' as const,
      checked: selectedField.disabled,
    },
    {
      name: 'hidden',
      label: 'Hidden',
      type: 'checkbox' as const,
      checked: selectedField.hidden,
    },
    ];
  }, [selectedField]);

  // Validation tab fields
  const validationFields = useMemo(() => {
    if (!selectedField) return [];
    const fields = [];
    const validation = selectedField.validation || [];

    const requiredRule = validation.find(v => v.type === 'required');
    fields.push({
      name: 'validation.required',
      label: 'Required',
      type: 'checkbox' as const,
      checked: !!requiredRule,
    });

    const minLengthRule = validation.find(v => v.type === 'minLength');
    fields.push({
      name: 'validation.minLength',
      label: 'Min Length',
      type: 'number' as const,
      value: minLengthRule?.value || '',
      placeholder: 'Minimum characters',
      min: 0,
    });

    const maxLengthRule = validation.find(v => v.type === 'maxLength');
    fields.push({
      name: 'validation.maxLength',
      label: 'Max Length',
      type: 'number' as const,
      value: maxLengthRule?.value || '',
      placeholder: 'Maximum characters',
      min: 0,
    });

    const patternRule = validation.find(v => v.type === 'pattern');
    fields.push({
      name: 'validation.pattern',
      label: 'Pattern (Regex)',
      type: 'text' as const,
      value: patternRule?.value instanceof RegExp ? patternRule.value.source : (patternRule?.value as string) || '',
      placeholder: 'e.g. ^[A-Z]{3}-\\d{4}$',
    });

    return fields;
  }, [selectedField]);

  // Type-specific fields
  const typeSpecificFields = useMemo(() => {
    if (!selectedField || !definition) return [];

    const fields = [];
    const config = selectedField as any;

    switch (selectedField.type) {
      case 'text':
      case 'email':
      case 'password':
      case 'url':
      case 'tel':
        if (config.minLength !== undefined) {
          fields.push({
            name: 'minLength',
            label: 'Min Length',
            type: 'number' as const,
            value: config.minLength,
            min: 0,
          });
        }
        if (config.maxLength !== undefined) {
          fields.push({
            name: 'maxLength',
            label: 'Max Length',
            type: 'number' as const,
            value: config.maxLength,
            min: 0,
          });
        }
        if (config.pattern !== undefined) {
          fields.push({
            name: 'pattern',
            label: 'Pattern (Regex)',
            type: 'text' as const,
            value: config.pattern instanceof RegExp ? config.pattern.source : config.pattern,
            placeholder: 'Regular expression pattern',
          });
        }
        break;

      case 'textarea':
        if (config.rows !== undefined) {
          fields.push({
            name: 'rows',
            label: 'Rows',
            type: 'number' as const,
            value: config.rows,
            min: 1,
            max: 20,
          });
        }
        if (config.minLength !== undefined) {
          fields.push({
            name: 'minLength',
            label: 'Min Length',
            type: 'number' as const,
            value: config.minLength,
            min: 0,
          });
        }
        if (config.maxLength !== undefined) {
          fields.push({
            name: 'maxLength',
            label: 'Max Length',
            type: 'number' as const,
            value: config.maxLength,
            min: 0,
          });
        }
        break;

      case 'number':
        if (config.min !== undefined) {
          fields.push({
            name: 'min',
            label: 'Minimum Value',
            type: 'number' as const,
            value: config.min,
          });
        }
        if (config.max !== undefined) {
          fields.push({
            name: 'max',
            label: 'Maximum Value',
            type: 'number' as const,
            value: config.max,
          });
        }
        if (config.step !== undefined) {
          fields.push({
            name: 'step',
            label: 'Step',
            type: 'number' as const,
            value: config.step,
            min: 0.01,
            step: 0.01,
          });
        }
        break;

      case 'select':
      case 'multiselect':
        fields.push({
          name: 'options',
          label: 'Options',
          type: 'options' as const,
          value: config.options || [],
          helpText: 'One option per line: value|label',
        });
        if (config.allowCustom !== undefined) {
          fields.push({
            name: 'allowCustom',
            label: 'Allow Custom Values',
            type: 'checkbox' as const,
            checked: config.allowCustom,
          });
        }
        if (config.searchable !== undefined) {
          fields.push({
            name: 'searchable',
            label: 'Searchable',
            type: 'checkbox' as const,
            checked: config.searchable,
          });
        }
        break;

      case 'radio':
        fields.push({
          name: 'options',
          label: 'Options',
          type: 'options' as const,
          value: config.options || [],
          helpText: 'One option per line: value|label',
        });
        if (config.inline !== undefined) {
          fields.push({
            name: 'inline',
            label: 'Inline Layout',
            type: 'checkbox' as const,
            checked: config.inline,
          });
        }
        break;

      case 'checkbox':
        if (config.options && config.options.length > 1) {
          fields.push({
            name: 'options',
            label: 'Options',
            type: 'options' as const,
            value: config.options || [],
            helpText: 'One option per line: value|label',
          });
        }
        break;

      case 'date':
      case 'datetime':
      case 'time':
        if (config.min !== undefined) {
          fields.push({
            name: 'min',
            label: 'Minimum Date',
            type: selectedField.type === 'time' ? 'time' : 'date' as const,
            value: config.min,
          });
        }
        if (config.max !== undefined) {
          fields.push({
            name: 'max',
            label: 'Maximum Date',
            type: selectedField.type === 'time' ? 'time' : 'date' as const,
            value: config.max,
          });
        }
        break;

      case 'file':
        if (config.accept !== undefined) {
          fields.push({
            name: 'accept',
            label: 'Accepted File Types',
            type: 'text' as const,
            value: Array.isArray(config.accept) ? config.accept.join(', ') : config.accept,
            placeholder: 'image/*, .pdf, .docx',
          });
        }
        if (config.maxSize !== undefined) {
          fields.push({
            name: 'maxSize',
            label: 'Max File Size (MB)',
            type: 'number' as const,
            value: config.maxSize,
            min: 1,
          });
        }
        if (config.multiple !== undefined) {
          fields.push({
            name: 'multiple',
            label: 'Allow Multiple Files',
            type: 'checkbox' as const,
            checked: config.multiple,
          });
        }
        if (config.maxFiles !== undefined) {
          fields.push({
            name: 'maxFiles',
            label: 'Max Files',
            type: 'number' as const,
            value: config.maxFiles,
            min: 1,
          });
        }
        break;

      case 'richtext':
        if (config.toolbar !== undefined) {
          fields.push({
            name: 'toolbar',
            label: 'Toolbar',
            type: 'select' as const,
            value: config.toolbar,
            options: [
              { value: 'full', label: 'Full' },
              { value: 'minimal', label: 'Minimal' },
            ],
          });
        }
        if (config.maxLength !== undefined) {
          fields.push({
            name: 'maxLength',
            label: 'Max Length',
            type: 'number' as const,
            value: config.maxLength,
            min: 0,
          });
        }
        break;

      case 'signature':
        if (config.backgroundColor !== undefined) {
          fields.push({
            name: 'backgroundColor',
            label: 'Background Color',
            type: 'color' as const,
            value: config.backgroundColor,
          });
        }
        if (config.penColor !== undefined) {
          fields.push({
            name: 'penColor',
            label: 'Pen Color',
            type: 'color' as const,
            value: config.penColor,
          });
        }
        if (config.penWidth !== undefined) {
          fields.push({
            name: 'penWidth',
            label: 'Pen Width',
            type: 'number' as const,
            value: config.penWidth,
            min: 1,
            max: 20,
          });
        }
        break;

      case 'rating':
        if (config.maxRating !== undefined) {
          fields.push({
            name: 'maxRating',
            label: 'Max Rating',
            type: 'number' as const,
            value: config.maxRating,
            min: 1,
            max: 10,
          });
        }
        if (config.icon !== undefined) {
          fields.push({
            name: 'icon',
            label: 'Icon',
            type: 'select' as const,
            value: config.icon,
            options: [
              { value: 'star', label: 'Star' },
              { value: 'heart', label: 'Heart' },
              { value: 'thumb', label: 'Thumb' },
            ],
          });
        }
        if (config.allowHalf !== undefined) {
          fields.push({
            name: 'allowHalf',
            label: 'Allow Half Ratings',
            type: 'checkbox' as const,
            checked: config.allowHalf,
          });
        }
        break;
    }

    return fields;
  }, [selectedField, definition]);

  if (!selectedField) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>
          <Icon name="Text" size={16} />
        </div>
        <h3 className={styles.emptyTitle}>No field selected</h3>
        <p className={styles.emptyText}>
          Click on a field in the canvas to configure its properties
        </p>
      </div>
    );
  }

  const fieldId = selectedField.id;

  const handleUpdate = (updates: Partial<FieldConfig>) => {
    updateField(fieldId, updates);
  };

  const handleChange = (name: string, value: any) => {
    // Handle nested properties like validation.required
    const keys = name.split('.');
    if (keys.length === 2) {
      const [parent, child] = keys;
      const currentParent = (selectedField as any)[parent] || {};
      const newParent = { ...currentParent, [child]: value };
      handleUpdate({ [parent]: newParent } as any);
    } else {
      handleUpdate({ [name]: value } as any);
    }
  };

  const renderField = (field: any) => {
    const { name, label, type, value, checked, placeholder, helpText, required, min, max, step, options, rows } = field;

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      let newValue: any;
      const target = e.currentTarget as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      if (type === 'checkbox') {
        newValue = (target as HTMLInputElement).checked;
      } else if (type === 'number') {
        newValue = target.value === '' ? '' : Number(target.value);
      } else if (type === 'options') {
        newValue = target.value
          .split('\n')
          .map((line: string) => line.trim())
          .filter((line: string) => line)
          .map((line: string) => {
            const parts = line.split('|');
            return { value: parts[0].trim(), label: parts[1]?.trim() || parts[0].trim() };
          });
      } else {
        newValue = target.value;
      }
      handleChange(name, newValue);
    };

    if (type === 'checkbox') {
      return (
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            id={`config-${name}`}
            checked={checked}
            onChange={handleInputChange}
            disabled={false}
          />
          <span className={styles.checkboxText}>{label}</span>
        </label>
      );
    }

    if (type === 'options') {
      return (
        <div className={styles.fieldGroup}>
          <label htmlFor={`config-${name}`} className={styles.fieldLabel}>
            {label}
          </label>
          <textarea
            id={`config-${name}`}
            className={`${styles.input} ${styles.textarea}`}
            value={value}
            onChange={handleInputChange}
            rows={6}
            placeholder={placeholder}
          />
          {helpText && <p className={styles.fieldHelp}>{helpText}</p>}
        </div>
      );
    }

    if (type === 'select') {
      return (
        <div className={styles.fieldGroup}>
          <label htmlFor={`config-${name}`} className={styles.fieldLabel}>
            {label} {required && <span className={styles.required}>*</span>}
          </label>
          <select id={`config-${name}`} className={styles.select} value={value} onChange={handleInputChange}>
            {options?.map((opt: any) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {helpText && <p className={styles.fieldHelp}>{helpText}</p>}
        </div>
      );
    }

    if (type === 'textarea') {
      return (
        <div className={styles.fieldGroup}>
          <label htmlFor={`config-${name}`} className={styles.fieldLabel}>
            {label} {required && <span className={styles.required}>*</span>}
          </label>
          <textarea
            id={`config-${name}`}
            className={styles.textarea}
            value={value}
            onChange={handleInputChange}
            rows={rows || 3}
          />
          {helpText && <p className={styles.fieldHelp}>{helpText}</p>}
        </div>
      );
    }

    const inputProps: any = {
      id: `config-${name}`,
      value,
      onChange: handleInputChange,
      placeholder,
      disabled: false,
    };

    return (
      <div className={styles.fieldGroup}>
        <label htmlFor={`config-${name}`} className={styles.fieldLabel}>
          {label} {required && <span className={styles.required}>*</span>}
        </label>
        <input
          {...inputProps}
          type={type}
          className={styles.input}
          min={min}
          max={max}
          step={step}
        />
        {helpText && <p className={styles.fieldHelp}>{helpText}</p>}
      </div>
    );
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.fieldInfo}>
          <span className={styles.fieldTypeBadge}>{selectedField.type}</span>
          <h2 className={styles.fieldTitle}>{selectedField.label || 'Untitled Field'}</h2>
        </div>
        <button
          type="button"
          className={styles.closeButton}
          onClick={() => selectField(null)}
          aria-label="Close panel"
        >
          <Icon name="X" size={16} />
        </button>
      </div>

      <div className={styles.tabs} role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`${styles.tab} ${activeTab === tab.id ? styles.active : ''}`}
            onClick={() => setActiveTab(tab.id)}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
          >
            <span className={styles.tabIcon} aria-hidden="true">{tab.icon}</span>
            <span className={styles.tabLabel}>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className={styles.content}>
        {activeTab === 'general' && (
          <div className={styles.tabPanel} id="panel-general" role="tabpanel" aria-labelledby="tab-general">
            {generalFields.map((field) => renderField(field))}
          </div>
        )}

        {activeTab === 'validation' && (
          <div className={styles.tabPanel} id="panel-validation" role="tabpanel" aria-labelledby="tab-validation">
            {validationFields.map((field) => renderField(field))}
          </div>
        )}

        {activeTab === 'advanced' && typeSpecificFields.length > 0 && (
          <div className={styles.tabPanel} id="panel-advanced" role="tabpanel" aria-labelledby="tab-advanced">
            {typeSpecificFields.map((field) => renderField(field))}
          </div>
        )}

        {activeTab === 'conditional' && (
          <div className={styles.tabPanel} id="panel-conditional" role="tabpanel" aria-labelledby="tab-conditional">
            <div className={styles.comingSoon}>
              <p>Conditional logic configuration coming soon</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}