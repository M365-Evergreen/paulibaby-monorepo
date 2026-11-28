/**
 * Form Builder - Main entry point component
 */

import React, { useEffect, useCallback } from 'react';
import { DndContext, closestCorners, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { FormBuilderProvider, useFormBuilder } from '../context';
import { FieldPalette } from './FieldPalette';
import { FormCanvas } from './FormCanvas';
import { FieldConfigPanel } from './FieldConfigPanel';
import { StepNavigator } from './StepNavigator';
import { PreviewToggle } from './PreviewToggle';
import type { FormSchema, FormBuilderProps } from '../types';
import styles from './FormBuilder.module.css';

function FormBuilderInner({
  onChange,
  onSave,
  className,
  style,
}: FormBuilderInnerProps) {
  const { state, exportSchema, canUndo, canRedo, undo, redo } = useFormBuilder();

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Ignore if typing in input
      const target = e.target as HTMLElement;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          if (canRedo) redo();
        } else {
          e.preventDefault();
          if (canUndo) undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        e.preventDefault();
        if (canRedo) redo();
      } else if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (onSave) {
          onSave(exportSchema());
        }
      }
    },
    [canUndo, canRedo, undo, redo, onSave, exportSchema]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Notify on schema change
  useEffect(() => {
    if (onChange) {
      onChange(state.schema);
    }
  }, [state.schema, onChange]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: (event) => {
        const target = event.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      },
    })
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Picked up ${active.data.current?.fieldType || 'field'}`,
          onDragOver: ({ active: _active, over }) => {
            if (over) {
              return `Over ${over.data.current?.stepId || 'canvas'}`;
            }
            return '';
          },
          onDragEnd: ({ active, over }) => {
            if (over) {
              return `Dropped ${active.data.current?.fieldType || 'field'} into ${over.data.current?.stepId || 'canvas'}`;
            }
            return `Dropped ${active.data.current?.fieldType || 'field'}`;
          },
          onDragCancel: ({ active }) => `Cancelled dragging ${active.data.current?.fieldType || 'field'}`,
        },
      }}
    >
      <div
        className={`${styles.builder} ${className || ''}`}
        style={style}
        role="application"
        aria-label="Form Builder"
      >
        {/* Top Bar */}
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <h1 className={styles.title}>{state.schema.title || 'Untitled Form'}</h1>
            {state.schema.description && (
              <p className={styles.description}>{state.schema.description}</p>
            )}
          </div>
          <div className={styles.headerRight}>
            <PreviewToggle />
            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.iconButton} ${!canUndo ? styles.disabled : ''}`}
                onClick={undo}
                disabled={!canUndo}
                aria-label="Undo"
                title="Undo (Ctrl+Z)"
              >
                ↶
              </button>
              <button
                type="button"
                className={`${styles.iconButton} ${!canRedo ? styles.disabled : ''}`}
                onClick={redo}
                disabled={!canRedo}
                aria-label="Redo"
                title="Redo (Ctrl+Shift+Z)"
              >
                ↷
              </button>
              {onSave && (
                <button
                  type="button"
                  className={styles.saveButton}
                  onClick={() => onSave(exportSchema())}
                  aria-label="Save form"
                >
                  Save
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Step Navigator */}
        <StepNavigator />

        {/* Main Content */}
        <main className={styles.main}>
          {/* Field Palette */}
          <aside className={styles.palette} aria-label="Field palette">
            <FieldPalette />
          </aside>

          {/* Canvas + Config Panel */}
          <div className={styles.canvasWrapper}>
            <div className={styles.canvasArea}>
              <FormCanvas />
            </div>

            {/* Field Config Panel */}
            <aside className={styles.configPanel} aria-label="Field configuration">
              <FieldConfigPanel />
            </aside>
          </div>
        </main>

        {/* Status Bar */}
        <footer className={styles.statusBar}>
          <div className={styles.statusLeft}>
            <span className={styles.statusItem}>
              {state.schema.steps.reduce((acc, step) => acc + step.fields.length, 0)} fields
            </span>
            <span className={styles.statusItem}>
              {state.schema.steps.length} step{state.schema.steps.length !== 1 ? 's' : ''}
            </span>
            {state.isPreviewMode && (
              <span className={styles.statusItem} style={{ color: 'var(--fb-color-primary)' }}>
                Preview Mode
              </span>
            )}
          </div>
          <div className={styles.statusRight}>
            <span className={styles.statusItem}>
              v{state.schema.version}
            </span>
            <span className={styles.statusItem}>
              {new Date(state.schema.updatedAt).toLocaleString()}
            </span>
          </div>
        </footer>
      </div>
    </DndContext>
  );
}

interface FormBuilderInnerProps extends FormBuilderProps {
  // Internal props
}

export function FormBuilder(props: FormBuilderProps) {
  const [schema, setSchema] = React.useState<FormSchema | undefined>(props.initialSchema);

  return (
    <FormBuilderProvider initialSchema={schema} onSchemaChange={setSchema}>
      <FormBuilderInner {...props} />
    </FormBuilderProvider>
  );
}

// Export types
export type { FormBuilderProps } from '../types';