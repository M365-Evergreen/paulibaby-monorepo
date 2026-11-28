/**
 * Field type registry for extensible field definitions
 */

import type {
  FieldType,
  FieldCategory,
  FieldConfig,
  FieldTypeDefinition,
  FieldComponentProps,
  FieldConfigPanelProps,
} from '../types';

type FieldComponent = React.FC<FieldComponentProps>;
type ConfigPanelComponent = React.FC<FieldConfigPanelProps>;
type ValidatorFunction = (value: unknown, config: FieldConfig) => string | null;
type DefaultValueFunction = (config: FieldConfig) => unknown;

interface RegisteredFieldType {
  type: FieldType;
  label: string;
  icon: React.ReactNode;
  category: FieldCategory;
  defaultConfig: Partial<FieldConfig>;
  component: FieldComponent;
  configPanel: ConfigPanelComponent;
  validate: ValidatorFunction;
  getDefaultValue: DefaultValueFunction;
}

class FieldRegistry {
  private fields = new Map<FieldType, RegisteredFieldType>();
  private categories = new Map<FieldCategory, FieldType[]>();

  /**
   * Register a new field type
   */
  register(definition: FieldTypeDefinition): void {
    const { type, category, ...rest } = definition;

    if (this.fields.has(type)) {
      console.warn(`Field type "${type}" is already registered. Overwriting.`);
    }

    this.fields.set(type, { type, category, ...rest });

    // Update category index
    if (!this.categories.has(category)) {
      this.categories.set(category, []);
    }
    const categoryFields = this.categories.get(category)!;
    if (!categoryFields.includes(type)) {
      categoryFields.push(type);
    }
  }

  /**
   * Get a field type definition
   */
  get(type: FieldType): RegisteredFieldType | undefined {
    return this.fields.get(type);
  }

  /**
   * Get all registered field types
   */
  getAll(): RegisteredFieldType[] {
    return Array.from(this.fields.values());
  }

  /**
   * Get field types by category
   */
  getByCategory(category: FieldCategory): RegisteredFieldType[] {
    const types = this.categories.get(category) || [];
    return types.map((type) => this.fields.get(type)!).filter(Boolean);
  }

  /**
   * Get all categories with their field types
   */
  getCategories(): Map<FieldCategory, RegisteredFieldType[]> {
    const result = new Map<FieldCategory, RegisteredFieldType[]>();
    for (const [category, types] of this.categories) {
      result.set(category, types.map((type) => this.fields.get(type)!).filter(Boolean));
    }
    return result;
  }

  /**
   * Check if a field type is registered
   */
  has(type: FieldType): boolean {
    return this.fields.has(type);
  }

  /**
   * Unregister a field type
   */
  unregister(type: FieldType): boolean {
    const field = this.fields.get(type);
    if (!field) return false;

    this.fields.delete(type);

    const categoryFields = this.categories.get(field.category);
    if (categoryFields) {
      const index = categoryFields.indexOf(type);
      if (index !== -1) {
        categoryFields.splice(index, 1);
      }
    }

    return true;
  }

  /**
   * Clear all registered field types
   */
  clear(): void {
    this.fields.clear();
    this.categories.clear();
  }
}

// Singleton instance
export const fieldRegistry = new FieldRegistry();

/**
 * Register a field type (convenience function)
 */
export function registerFieldType(definition: FieldTypeDefinition): void {
  fieldRegistry.register(definition);
}

/**
 * Get a field type definition (convenience function)
 */
export function getFieldType(type: FieldType): RegisteredFieldType | undefined {
  return fieldRegistry.get(type);
}

/**
 * Get all registered field types (convenience function)
 */
export function getAllFieldTypes(): RegisteredFieldType[] {
  return fieldRegistry.getAll();
}

/**
 * Get field types by category (convenience function)
 */
export function getFieldTypesByCategory(category: FieldCategory): RegisteredFieldType[] {
  return fieldRegistry.getByCategory(category);
}