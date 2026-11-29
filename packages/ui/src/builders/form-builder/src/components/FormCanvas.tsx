/**
 * Form Canvas - Drop zone for fields with sortable list
 */

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useFormBuilder, useActiveStep } from '../context';
import { FieldRenderer } from './FieldRenderer';
import type { FieldConfig } from '../types';
import styles from './FormCanvas.module.css';
import { Icon } from 'lucide-react';

interface SortableFieldProps {
  field: FieldConfig;
  index: number;
}

function SortableField({ field, index }: SortableFieldProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
    data: { fieldType: field.type },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.fieldItem} ${isDragging ? styles.dragging : ''}`}
      {...attributes}
      {...listeners}
      data-field-id={field.id}
    >
      <FieldRenderer field={field} index={index} />
    </div>
  );
}

export function FormCanvas() {
  const { isPreviewMode } = useFormBuilder();
  const activeStep = useActiveStep();
  const fields = activeStep?.fields || [];

  const {
    setNodeRef,
    isOver,
  } = useDroppable({
    id: 'form-canvas',
    data: { stepId: activeStep?.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`${styles.canvas} ${isOver ? styles.dragOver : ''} ${isPreviewMode ? styles.preview : ''}`}
      role="list"
      aria-label="Form fields"
      data-step-id={activeStep?.id}
    >
      <SortableContext
        items={fields.map((f) => f.id)}
        strategy={verticalListSortingStrategy}
      >
        {fields.length === 0 ? (
          <div className={styles.emptyState} data-empty>
            <div className={styles.emptyIcon}>
              <Icon name="File" size={16} />
            </div>
            <h3 className={styles.emptyTitle}>No fields yet</h3>
            <p className={styles.emptyText}>
              Drag fields from the palette to build your form
            </p>
            <div className={styles.dropHint}>
              Drop zone active
            </div>
          </div>
        ) : (
          <>
            {fields.map((field, index) => (
              <SortableField key={field.id} field={field} index={index} />
            ))}
            <div
              className={styles.dropIndicator}
              data-drop-target
              role="presentation"
              aria-hidden="true"
            >
              <span className={styles.dropLine} />
              <span className={styles.dropLabel}>Drop field here</span>
            </div>
          </>
        )}
      </SortableContext>
    </div>
  );
}