/**
 * Step Navigator - Multi-step form navigation
 */

import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useFormBuilder, useActiveStep } from '../context';
import type { FormStep } from '../types';
import styles from './StepNavigator.module.css';
import { Icon } from 'lucide-react';

interface SortableStepProps {
  step: FormStep;
  index: number;
}

function SortableStep({ step, index }: SortableStepProps) {
  const { state, setActiveStep, removeStep, duplicateStep } = useFormBuilder();
  const isActive = state.activeStepId === step.id;
  const hasFields = step.fields.length > 0;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: step.id,
    data: { stepId: step.id },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveStep(step.id);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state.schema.steps.length > 1) {
      removeStep(step.id);
    }
  };

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation();
    duplicateStep(step.id);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.stepItem} ${isActive ? styles.active : ''} ${isDragging ? styles.dragging : ''} ${!hasFields ? styles.empty : ''}`}
      {...attributes}
      {...listeners}
      data-step-id={step.id}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label={`Step ${index + 1}: ${step.title}`}
      aria-pressed={isActive}
      aria-disabled={false}
    >
      <div className={styles.stepContent}>
        <span className={styles.stepNumber} aria-hidden="true">{index + 1}</span>
        <div className={styles.stepInfo}>
          <span className={styles.stepTitle}>{step.title || `Step ${index + 1}`}</span>
          {step.description && <span className={styles.stepDescription}>{step.description}</span>}
          <span className={styles.stepFieldCount}>
            {step.fields.length} field{step.fields.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      <div className={styles.stepActions}>
        <button
          type="button"
          className={styles.actionButton}
          onClick={handleDuplicate}
          aria-label="Duplicate step"
          title="Duplicate step"
        >
          <Icon name="Square" size={16} />
        </button>
        {state.schema.steps.length > 1 && (
          <button
            type="button"
            className={`${styles.actionButton} ${styles.removeButton}`}
            onClick={handleRemove}
            aria-label="Remove step"
            title="Remove step"
          >
            <Icon name="X" size={16} />
          </button>
        )}
        <span className={styles.dragHandle} aria-hidden="true">⋮⋮</span>
      </div>
    </div>
  );
}

export function StepNavigator() {
  const { state, addStep, setActiveStep } = useFormBuilder();
  const activeStep = useActiveStep();
  const steps = state.schema.steps;

  const handleAddStep = () => {
    const newTitle = `Step ${steps.length + 1}`;
    addStep(newTitle);
  };

  return (
    <div className={styles.navigator} role="navigation" aria-label="Form steps">
      <div className={styles.header}>
        <h2 className={styles.title}>Steps</h2>
        <button
          type="button"
          className={styles.addButton}
          onClick={handleAddStep}
          aria-label="Add step"
        >
          <span aria-hidden="true">+</span> Add Step
        </button>
      </div>

      <SortableContext
        items={steps.map((s) => s.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className={styles.steps} role="tablist">
          {steps.map((step, index) => (
            <SortableStep
              key={step.id}
              step={step}
              index={index}
            />
          ))}
        </div>
      </SortableContext>

      {state.isPreviewMode && activeStep && (
        <div className={styles.previewNav}>
          <button
            type="button"
            className={styles.navButton}
            disabled={steps.indexOf(activeStep) === 0}
            onClick={() => {
              const currentIndex = steps.indexOf(activeStep);
              if (currentIndex > 0) setActiveStep(steps[currentIndex - 1].id);
            }}
            aria-label="Previous step"
          >
            ← Previous
          </button>
          <span className={styles.stepProgress}>
            Step {steps.indexOf(activeStep) + 1} of {steps.length}
          </span>
          <button
            type="button"
            className={styles.navButton}
            disabled={steps.indexOf(activeStep) === steps.length - 1}
            onClick={() => {
              const currentIndex = steps.indexOf(activeStep);
              if (currentIndex < steps.length - 1) setActiveStep(steps[currentIndex + 1].id);
            }}
            aria-label="Next step"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}