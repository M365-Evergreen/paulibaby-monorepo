# @paulibaby/form-builder

A powerful, accessible, and extensible drag-and-drop form builder for React applications. Build complex multi-step forms with a visual interface, then export the schema for rendering in your application.

## Features

- 🎯 **Drag & Drop Builder** — Intuitive visual form authoring with dnd-kit
- 📝 **17 Field Types** — Text, email, password, number, select, checkbox, radio, date/time, file upload, rich text, signature, rating, and more
- 🧭 **Multi-Step Forms** — Wizard-style forms with step navigation and validation
- 🎨 **Theming System** — CSS Variables for complete customization (light/dark mode built-in)
- ♿ **Accessible** — WCAG AA compliant, keyboard navigation, ARIA labels, screen reader support
- 🔌 **Extensible** — Register custom field types via the Field Registry
- 📦 **Schema Export/Import** — JSON Schema compatible, versioned schemas
- ↩️ **Undo/Redo** — Full history with 50-step limit
- 📱 **Responsive** — Works on desktop and mobile
- 🏷️ **TypeScript** — Full type safety with comprehensive type exports

## Installation

```bash
npm install @paulibaby/form-builder
# or
yarn add @paulibaby/form-builder
# or
pnpm add @paulibaby/form-builder
```

### Peer Dependencies

Ensure you have React 18+ installed:

```bash
npm install react react-dom
```

## Quick Start

```tsx
import { FormBuilder, useFormBuilder } from '@paulibaby/form-builder';
import '@paulibaby/form-builder/styles'; // Import CSS variables
import { useState } from 'react';

function MyFormBuilder() {
  const [schema, setSchema] = useState(initialSchema);

  const handleSave = (savedSchema) => {
    console.log('Form saved:', savedSchema);
    // Send to your API, save to database, etc.
  };

  return (
    <div style={{ height: '100vh' }}>
      <FormBuilder
        initialSchema={schema}
        onChange={setSchema}
        onSave={handleSave}
      />
    </div>
  );
}
```

## Importing Styles

The library uses CSS Variables for theming. Import the styles once in your application:

```tsx
// In your main App.tsx or index.tsx
import '@paulibaby/form-builder/styles';
```

This injects the CSS custom properties (variables) into `:root`. You can then customize them globally:

```css
/* In your global CSS */
:root {
  --fb-color-primary: #your-brand-color;
  --fb-color-background: #your-bg-color;
  /* ... other variables */
}

/* Dark mode override */
[data-theme="dark"] {
  --fb-color-background: #0f172a;
  --fb-color-surface: #1e293b;
  /* ... */
}
```

## API Reference

### `FormBuilder` Component

Main entry point component. Wraps the entire builder UI.

```tsx
interface FormBuilderProps {
  /** Initial form schema to load */
  initialSchema?: FormSchema;
  
  /** Called when schema changes (debounced) */
  onChange?: (schema: FormSchema) => void;
  
  /** Called when user clicks Save button */
  onSave?: (schema: FormSchema) => void;
  
  /** Additional CSS class */
  className?: string;
  
  /** Inline styles */
  style?: React.CSSProperties;
}
```

### `useFormBuilder` Hook

Access form builder state and actions from anywhere in your component tree (must be within `FormBuilderProvider`).

```tsx
const {
  // State
  state,              // Full FormBuilderState
  schema,             // Current FormSchema
  selectedField,      // Currently selected FieldConfig | undefined
  activeStep,         // Current FormStep | undefined
  formValues,         // FormValues (for preview/runtime)
  formErrors,         // FormErrors (for preview/runtime)
  isPreviewMode,      // boolean
  currentStepIndex,   // number
  canUndo,            // boolean
  canRedo,            // boolean
  
  // Field Actions
  addField,
  removeField,
  updateField,
  reorderFields,
  moveFieldBetweenSteps,
  duplicateField,
  selectField,
  
  // Step Actions
  addStep,
  removeStep,
  updateStep,
  reorderSteps,
  duplicateStep,
  setActiveStep,
  
  // Mode
  togglePreview,
  
  // Form Settings
  setFormSettings,
  setFormTitle,
  setFormDescription,
  
  // Schema
  loadSchema,
  exportSchema,
  
  // History
  undo,
  redo,
  
  // Form Runtime (for preview/consumer)
  setFieldValue,
  setFieldError,
  validateField,
  validateStep,
  validateAll,
  resetForm,
  nextStep,
  prevStep,
  goToStep,
} = useFormBuilder();
```

### Selector Hooks

For more granular subscriptions (avoid re-renders):

```tsx
import {
  useFormBuilderState,
  useFormBuilderSchema,
  useFormBuilderActions,
  useSelectedField,
  useActiveStep,
  useFormValues,
  useFormErrors,
  useIsPreviewMode,
  useCurrentStepIndex,
} from '@paulibaby/form-builder';
```

## Schema Types

### `FormSchema`

```typescript
interface FormSchema {
  id: string;
  title: string;
  description?: string;
  steps: FormStep[];
  settings: FormSettings;
  version: number;
  createdAt: string;    // ISO 8601
  updatedAt: string;    // ISO 8601
}
```

### `FormStep`

```typescript
interface FormStep {
  id: string;
  title: string;
  description?: string;
  fields: FieldConfig[];
}
```

### `FormSettings`

```typescript
interface FormSettings {
  submitButtonText: string;
  showProgressBar: boolean;
  allowDraftSave: boolean;
  theme?: 'light' | 'dark' | 'system';
}
```

### `FieldConfig`

Union type of all field configurations. All fields extend `BaseFieldConfig`:

```typescript
interface BaseFieldConfig {
  id: string;
  type: FieldType;
  label: string;
  name: string;           // Used as key in form data
  required: boolean;
  disabled: boolean;
  hidden: boolean;
  placeholder?: string;
  defaultValue?: unknown;
  helpText?: string;
  validation?: ValidationRule[];
  conditionalLogic?: ConditionalLogic;
}
```

## Advanced Usage

### Custom Field Types

Register your own field types:

```tsx
import { registerFieldType, getFieldType, type FieldTypeDefinition } from '@paulibaby/form-builder';
import { MyCustomField } from './MyCustomField';
import { MyCustomConfigPanel } from './MyCustomConfigPanel';

const customFieldDef: FieldTypeDefinition = {
  type: 'custom-field',
  label: 'Custom Field',
  icon: '🔧',
  category: 'advanced',
  defaultConfig: {
    type: 'custom-field',
    label: 'Custom Field',
    name: 'customField',
    required: false,
    disabled: false,
    hidden: false,
    // ... your custom config
  },
  component: MyCustomField,
  configPanel: MyCustomConfigPanel,
  validate: (value, config) => {
    // Return error string or null
    return null;
  },
  getDefaultValue: (config) => config.defaultValue ?? '',
};

// Register (typically in your app initialization)
registerFieldType(customFieldDef);
```

### Programmatic Schema Manipulation

```tsx
import { useFormBuilder } from '@paulibaby/form-builder';

function FormActions() {
  const { 
    schema, 
    exportSchema, 
    loadSchema,
    addField,
    addStep 
  } = useFormBuilder();

  const handleImport = (jsonString: string) => {
    const imported = JSON.parse(jsonString);
    loadSchema(imported);
  };

  const handleExport = () => {
    const json = exportSchema();
    downloadJSON(json, 'form-schema.json');
  };

  const addTextField = () => {
    addField({
      id: `field_${Date.now()}`,
      type: 'text',
      label: 'New Text Field',
      name: `field_${Date.now()}`,
      required: false,
      disabled: false,
      hidden: false,
      placeholder: '',
      validation: [],
    });
  };

  return (
    <div>
      <button onClick={handleExport}>Export JSON</button>
      <input type="file" onChange={(e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (evt) => handleImport(evt.target?.result as string);
        reader.readAsText(file);
      }} />
      <button onClick={addTextField}>Add Text Field</button>
    </div>
  );
}
```

### Preview Mode / Form Runtime

The builder includes a preview mode. For rendering forms in your application (without the builder UI), use the schema with your own renderer or the preview mode:

```tsx
import { FormBuilder, useFormBuilder } from '@paulibaby/form-builder';

function FormPreview({ schema }: { schema: FormSchema }) {
  const { 
    formValues, 
    formErrors,
    setFieldValue,
    validateAll,
    nextStep,
    prevStep,
    goToStep,
    currentStepIndex,
    state,
  } = useFormBuilder();

  // Load the schema
  useEffect(() => {
    loadSchema(schema);
  }, [schema]);

  const handleSubmit = () => {
    if (validateAll()) {
      console.log('Form submitted:', formValues);
      // Submit to your API
    }
  };

  const activeStep = state.schema.steps[currentStepIndex];

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
      {activeStep?.fields.map((field) => (
        <FieldRenderer 
          key={field.id}
          config={field}
          value={formValues[field.name]}
          onChange={(val) => setFieldValue(field.name, val)}
          error={formErrors[field.name]}
        />
      ))}
      
      {state.schema.steps.length > 1 && (
        <div className="step-navigation">
          <button 
            type="button" 
            onClick={prevStep}
            disabled={currentStepIndex === 0}
          >
            Previous
          </button>
          <span>Step {currentStepIndex + 1} of {state.schema.steps.length}</span>
          <button 
            type="button" 
            onClick={nextStep}
            disabled={currentStepIndex === state.schema.steps.length - 1}
          >
            Next
          </button>
        </div>
      )}
      
      <button type="submit">Submit</button>
    </form>
  );
}
```

### JSON Schema Export/Import

```tsx
import { 
  schemaToJsonSchema, 
  jsonSchemaToSchema,
  exportSchemaAsJson,
  importSchemaFromJson 
} from '@paulibaby/form-builder';

// Export to JSON Schema (for backend validation, etc.)
const jsonSchema = schemaToJsonSchema(formSchema);
const jsonString = exportSchemaAsJson(formSchema);

// Import from JSON Schema
const importedSchema = importSchemaFromJson(jsonString, 'My Form Title');
```

## Theming

### CSS Variables Reference

```css
:root {
  /* Colors */
  --fb-color-primary: #2563eb;
  --fb-color-primary-hover: #1d4ed8;
  --fb-color-background: #ffffff;
  --fb-color-surface: #f8fafc;
  --fb-color-border: #e2e8f0;
  --fb-color-text: #1e293b;
  --fb-color-text-muted: #64748b;
  --fb-color-error: #dc2626;
  --fb-color-success: #16a34a;
  --fb-color-warning: #d97706;
  --fb-color-focus: #2563eb;

  /* Spacing */
  --fb-space-xs: 4px;
  --fb-space-sm: 8px;
  --fb-space-md: 16px;
  --fb-space-lg: 24px;
  --fb-space-xl: 32px;

  /* Border Radius */
  --fb-radius-sm: 4px;
  --fb-radius-md: 8px;
  --fb-radius-lg: 12px;
  --fb-radius-full: 9999px;

  /* Shadows */
  --fb-shadow-sm: 0 1px 2px rgb(0 0 0 / 0.05);
  --fb-shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  --fb-shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1);

  /* Transitions */
  --fb-transition-fast: 150ms ease;
  --fb-transition-normal: 250ms ease;

  /* Typography */
  --fb-font-sans: system-ui, -apple-system, sans-serif;
  --fb-font-mono: ui-monospace, monospace;

  /* Z-index */
  --fb-z-dropdown: 100;
  --fb-z-modal: 200;
  --fb-z-tooltip: 300;
}

/* Dark mode (auto-applied when [data-theme="dark"] on html/body) */
[data-theme="dark"] {
  --fb-color-background: #0f172a;
  --fb-color-surface: #1e293b;
  --fb-color-border: #334155;
  --fb-color-text: #f1f5f9;
  --fb-color-text-muted: #94a3b8;
}

/* High contrast mode */
@media (prefers-contrast: high) {
  :root {
    --fb-color-border: currentColor;
    --fb-shadow-md: 0 0 0 2px currentColor;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  :root {
    --fb-transition-fast: 0ms;
    --fb-transition-normal: 0ms;
  }
}
```

### Custom Theme Example

```css
/* your-theme.css */
:root {
  --fb-color-primary: #7c3aed;
  --fb-color-primary-hover: #6d28d9;
  --fb-color-background: #fafafa;
  --fb-color-surface: #ffffff;
  --fb-color-border: #e5e7eb;
  --fb-radius-md: 6px;
  --fb-shadow-md: 0 2px 8px rgb(0 0 0 / 0.08);
  --fb-font-sans: 'Inter', system-ui, sans-serif;
}

[data-theme="dark"] {
  --fb-color-primary: #a78bfa;
  --fb-color-primary-hover: #c4b5fd;
  --fb-color-background: #111827;
  --fb-color-surface: #1f2937;
  --fb-color-border: #374151;
  --fb-color-text: #f9fafb;
  --fb-color-text-muted: #9ca3af;
}
```

## Field Types Included

| Type | Category | Description |
|------|----------|-------------|
| `text` | basic | Single-line text input |
| `email` | basic | Email with validation |
| `password` | basic | Password input |
| `url` | basic | URL with validation |
| `tel` | basic | Phone number |
| `textarea` | basic | Multi-line text |
| `number` | basic | Numeric input with min/max/step |
| `select` | basic | Single select dropdown |
| `multiselect` | basic | Multiple select |
| `checkbox` | basic | Single or multiple checkboxes |
| `radio` | basic | Radio button group |
| `date` | advanced | Date picker |
| `datetime` | advanced | Date & time picker |
| `time` | advanced | Time picker |
| `file` | advanced | Drag-drop file upload |
| `richtext` | advanced | Rich text editor (placeholder) |
| `signature` | advanced | Canvas signature pad |
| `rating` | advanced | Star/heart/thumb rating |

## Accessibility

The form builder is built with accessibility in mind:

- **Keyboard Navigation** — All interactions work via keyboard (Tab, Arrows, Enter, Escape, Delete)
- **ARIA Labels** — Proper roles and labels for screen readers
- **Focus Management** — Focus moves logically during drag-drop, step changes
- **Live Regions** — Drag announcements for screen readers
- **Color Contrast** — WCAG AA compliant in both light/dark modes
- **Reduced Motion** — Respects `prefers-reduced-motion`
- **High Contrast** — Supports `prefers-contrast: high`

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 15+
- Edge 90+

## Build Output

The package provides dual ESM/CJS builds with TypeScript declarations:

```
dist/
├── index.es.js       # ESM bundle
├── index.umd.js      # UMD bundle
├── index.css         # CSS variables
├── index.d.ts        # Main type declarations
├── components/       # Component types
├── context/          # Context types
├── hooks/            # Hook types
├── types/            # All type exports
└── utils/            # Utility types
```

## Package.json Configuration

For proper tree-shaking and type resolution, ensure your `package.json` has:

```json
{
  "type": "module",
  "main": "./dist/index.umd.js",
  "module": "./dist/index.es.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.es.js",
      "require": "./dist/index.umd.js",
      "types": "./dist/index.d.ts"
    },
    "./styles": "./dist/index.css"
  }
}
```

## Migration from v0.x

If upgrading from a pre-1.0 version:

1. **CSS Import** — Changed from `import '@paulibaby/form-builder/dist/index.css'` to `import '@paulibaby/form-builder/styles'`
2. **Context** — `FormBuilderProvider` is now internal; use `FormBuilder` component or `useFormBuilder` directly
3. **Field Registry** — Now uses `registerFieldType()` function instead of class-based registry
4. **Types** — Some type names changed (e.g., `FieldConfig` union is now the primary type)

## License

MIT License - see LICENSE file for details.

## Contributing

Contributions welcome! Please read CONTRIBUTING.md for guidelines.

## Support

- 📖 [Documentation](https://github.com/paulibaby/form-builder#readme)
- 🐛 [Issue Tracker](https://github.com/paulibaby/form-builder/issues)
- 💬 [Discussions](https://github.com/paulibaby/form-builder/discussions)