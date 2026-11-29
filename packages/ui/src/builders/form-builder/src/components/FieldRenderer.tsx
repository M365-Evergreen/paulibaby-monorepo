/**
 * Field Renderer - Maps field config to appropriate field component
 */

import { getFieldType } from '../utils';
import { useFormBuilder } from '../context';
import type { FieldConfig } from '../types';
import styles from './FieldRenderer.module.css';
import { Icon } from 'lucide-react';

interface FieldRendererProps {
  field: FieldConfig;
  index: number;
}

export function FieldRenderer({ field }: FieldRendererProps) {
  const { state, selectField, removeField, duplicateField, isPreviewMode } = useFormBuilder();
  const isSelected = state.selectedFieldId === field.id;
  const definition = getFieldType(field.type);

  // Get the field component from registry
  const Component = definition?.component;

  const handleSelect = (e: React.MouseEvent) => {
    if (!isPreviewMode) {
      e.stopPropagation();
      selectField(field.id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (isSelected && !isPreviewMode) {
        e.preventDefault();
        removeField(field.id);
        selectField(null);
      }
    } else if (e.key === 'Escape') {
      selectField(null);
    } else if (e.key === 'Enter' && e.ctrlKey) {
      if (isSelected && !isPreviewMode) {
        e.preventDefault();
        duplicateField(field.id);
      }
    }
  };

  if (!Component) {
    return (
      <div
        className={`${styles.fieldWrapper} ${styles.unknown}`}
        data-field-id={field.id}
        data-field-type={field.type}
        onClick={handleSelect}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-label={`Unknown field type: ${field.type}`}
        aria-pressed={isSelected}
      >
        <div className={styles.unknownContent}>
          <span className={styles.unknownIcon} aria-hidden="true">❓</span>
          <span className={styles.unknownLabel}>Unknown field type: {field.type}</span>
        </div>
        {!isPreviewMode && (
          <div className={styles.fieldActions}>
            <button
              type="button"
              className={styles.actionButton}
              onClick={(e) => {
                e.stopPropagation();
                removeField(field.id);
              }}
              aria-label="Remove field"
            >
              <Icon name="X" size={16} />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`${styles.fieldWrapper} ${isSelected ? styles.selected : ''} ${isPreviewMode ? styles.preview : ''}`}
      data-field-id={field.id}
      data-field-type={field.type}
      onClick={handleSelect}
      onKeyDown={handleKeyDown}
      tabIndex={isPreviewMode ? -1 : 0}
      role="button"
      aria-label={`${field.label || field.type} field`}
      aria-pressed={isSelected}
      aria-describedby={field.helpText ? `${field.id}-help` : undefined}
    >
      {!isPreviewMode && (
        <div className={styles.dragHandle} aria-label="Drag to reorder" aria-hidden="true">
          ⋮⋮
        </div>
      )}

      <div className={styles.fieldContent}>
        <Component
          config={field}
          value={undefined} // Will be filled by form runtime
          onChange={() => {}} // Will be filled by form runtime
          error={undefined}
          disabled={field.disabled || field.hidden}
          readOnly={isPreviewMode}
          id={field.id}
        />
      </div>

      {!isPreviewMode && (
        <div className={styles.fieldActions}>
          <button
            type="button"
            className={`${styles.actionButton} ${styles.duplicateButton}`}
            onClick={(e) => {
              e.stopPropagation();
              duplicateField(field.id);
            }}
            aria-label="Duplicate field"
            title="Duplicate (Ctrl+Enter)"
          >
            <Icon name="Square" size={16} />
          </button>
          <button
            type="button"
            className={`${styles.actionButton} ${styles.removeButton}`}
            onClick={(e) => {
              e.stopPropagation();
              removeField(field.id);
              selectField(null);
            }}
            aria-label="Remove field"
            title="Delete"
          >
            <Icon name="X" size={16} />
          </button>
        </div>
      )}

      {isSelected && !isPreviewMode && (
        <div className={styles.selectionIndicator} aria-hidden="true" />
      )}
    </div>
  );
}