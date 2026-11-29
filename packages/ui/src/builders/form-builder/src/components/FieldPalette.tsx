/**
 * Field Palette - Draggable field types sidebar
 */

import { useMemo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { getFieldTypesByCategory } from '../utils';
import type { FieldCategory, FieldTypeDefinition } from '../types';
import styles from './FieldPalette.module.css';
import { Icon } from 'lucide-react';

const CATEGORY_LABELS: Record<FieldCategory, string> = {
  basic: 'Basic Fields',
  advanced: 'Advanced Fields',
  layout: 'Layout',
};

const CATEGORY_ICONS: Record<FieldCategory, React.ReactNode> = {
  basic: <Icon name="Text" size={16} />,
  advanced: <Icon name="Zap" size={16} />,
  layout: <Icon name="Ruler" size={16} />,
};

interface FieldPaletteItemProps {
  definition: FieldTypeDefinition;
}

function FieldPaletteItem({ definition }: FieldPaletteItemProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: definition.type,
    data: { fieldType: definition.type },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.item} ${isDragging ? styles.dragging : ''}`}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-label={`Add ${definition.label} field`}
    >
      <span className={styles.icon} aria-hidden="true">
        {definition.icon}
      </span>
      <div className={styles.content}>
        <span className={styles.label}>{definition.label}</span>
        <span className={styles.type}>{definition.type}</span>
      </div>
      <span className={styles.dragHandle} aria-hidden="true">⋮⋮</span>
    </div>
  );
}

export function FieldPalette() {
  const categories = useMemo(() => {
    const cats = new Map<FieldCategory, FieldTypeDefinition[]>();
    for (const category of ['basic', 'advanced', 'layout'] as FieldCategory[]) {
      const types = getFieldTypesByCategory(category);
      if (types.length > 0) {
        cats.set(category, types);
      }
    }
    return cats;
  }, []);

  if (categories.size === 0) {
    return (
      <div className={styles.empty}>
        <p>No field types registered</p>
        <p className={styles.hint}>Register field types using registerFieldType()</p>
      </div>
    );
  }

  return (
    <div className={styles.palette} role="listbox" aria-label="Available field types">
      <div className={styles.header}>
        <h2 className={styles.title}>Add Fields</h2>
        <p className={styles.subtitle}>Drag to form canvas</p>
      </div>
      <div className={styles.categories}>
        {Array.from(categories.entries()).map(([category, types]) => (
          <div key={category} className={styles.category}>
            <div className={styles.categoryHeader}>
              <span className={styles.categoryIcon} aria-hidden="true">
                {CATEGORY_ICONS[category]}
              </span>
              <span className={styles.categoryLabel}>{CATEGORY_LABELS[category]}</span>
            </div>
            <div className={styles.items} role="group" aria-label={CATEGORY_LABELS[category]}>
              {types.map((definition) => (
                <FieldPaletteItem key={definition.type} definition={definition} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}