/**
 * Form Builder Reducer - State management for the form builder
 */

import type { FormSchema, FormStep, FormSettings, FieldConfig } from '../types';
import { generateId, generateFieldId, generateStepId } from '../utils';

// ============================================
// State Types
// ============================================

export interface FormBuilderState {
  schema: FormSchema;
  selectedFieldId: string | null;
  activeStepId: string;
  isPreviewMode: boolean;
  history: FormSchema[];
  historyIndex: number;
}

// ============================================
// Action Types
// ============================================

export type FormBuilderAction =
  // Field actions
  | { type: 'ADD_FIELD'; payload: { field: FieldConfig; stepId?: string; index?: number } }
  | { type: 'REMOVE_FIELD'; payload: { fieldId: string; stepId?: string } }
  | { type: 'UPDATE_FIELD'; payload: { fieldId: string; updates: Partial<FieldConfig>; stepId?: string } }
  | { type: 'REORDER_FIELDS'; payload: { fieldIds: string[]; stepId?: string } }
  | { type: 'MOVE_FIELD_BETWEEN_STEPS'; payload: { fieldId: string; fromStepId: string; toStepId: string; index: number } }
  | { type: 'DUPLICATE_FIELD'; payload: { fieldId: string; stepId?: string } }

  // Step actions
  | { type: 'ADD_STEP'; payload: { title?: string; index?: number } }
  | { type: 'REMOVE_STEP'; payload: { stepId: string } }
  | { type: 'UPDATE_STEP'; payload: { stepId: string; updates: Partial<FormStep> } }
  | { type: 'REORDER_STEPS'; payload: { stepIds: string[] } }
  | { type: 'DUPLICATE_STEP'; payload: { stepId: string } }
  | { type: 'SET_ACTIVE_STEP'; payload: { stepId: string } }

  // Selection & Mode
  | { type: 'SELECT_FIELD'; payload: { fieldId: string | null } }
  | { type: 'TOGGLE_PREVIEW'; payload: boolean }

  // Form settings
  | { type: 'SET_FORM_SETTINGS'; payload: Partial<FormSettings> }
  | { type: 'SET_FORM_TITLE'; payload: string }
  | { type: 'SET_FORM_DESCRIPTION'; payload: string }

  // Schema loading
  | { type: 'LOAD_SCHEMA'; payload: FormSchema }

  // History
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'RESET_HISTORY' }
  | { type: 'CLEAR_HISTORY' }

  // Reset
  | { type: 'RESET' };

// ============================================
// Initial State
// ============================================

const createInitialSchema = (): FormSchema => {
  const now = new Date().toISOString();
  const stepId = generateStepId();
  return {
    id: generateId(),
    title: 'Untitled Form',
    description: '',
    steps: [
      {
        id: stepId,
        title: 'Step 1',
        description: '',
        fields: [],
      },
    ],
    settings: {
      submitButtonText: 'Submit',
      showProgressBar: true,
      allowDraftSave: false,
      theme: 'system',
    },
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
};

export const initialState: FormBuilderState = {
  schema: createInitialSchema(),
  selectedFieldId: null,
  activeStepId: '',
  isPreviewMode: false,
  history: [],
  historyIndex: -1,
};

// Initialize activeStepId after schema creation
initialState.activeStepId = initialState.schema.steps[0]?.id || '';

// ============================================
// Helper Functions
// ============================================

function findStep(state: FormBuilderState, stepId?: string): FormStep | undefined {
  const targetStepId = stepId || state.activeStepId;
  return state.schema.steps.find((s) => s.id === targetStepId);
}

function findFieldIndex(step: FormStep, fieldId: string): number {
  return step.fields.findIndex((f) => f.id === fieldId);
}

function updateStepInSchema(schema: FormSchema, stepId: string, updater: (step: FormStep) => FormStep): FormSchema {
  return {
    ...schema,
    steps: schema.steps.map((step) => (step.id === stepId ? updater(step) : step)),
    updatedAt: new Date().toISOString(),
    version: schema.version + 1,
  };
}

function updateFieldInStep(step: FormStep, fieldId: string, updates: Partial<FieldConfig>): FormStep {
  return {
    ...step,
    fields: step.fields.map((field) => (field.id === fieldId ? { ...field, ...updates } as FieldConfig : field)),
  };
}

function addToHistory(state: FormBuilderState, newSchema: FormSchema): FormBuilderState {
  const newHistory = state.history.slice(0, state.historyIndex + 1);
  newHistory.push(state.schema);
  // Limit history to 50 entries
  if (newHistory.length > 50) {
    newHistory.shift();
  }
  return {
    ...state,
    schema: newSchema,
    history: newHistory,
    historyIndex: newHistory.length - 1,
  };
}

// ============================================
// Reducer
// ============================================

export function formBuilderReducer(state: FormBuilderState, action: FormBuilderAction): FormBuilderState {
  // Helper to create new state with history
  const withHistory = (newSchema: FormSchema) => addToHistory(state, newSchema);

  switch (action.type) {
    // ----------------------------------------
    // Field Actions
    // ----------------------------------------
    case 'ADD_FIELD': {
      const { field, stepId, index } = action.payload;
      const targetStepId = stepId || state.activeStepId;
      const step = findStep(state, targetStepId);
      if (!step) return state;

      const newFields = [...step.fields];
      const insertIndex = index !== undefined ? index : newFields.length;
      newFields.splice(insertIndex, 0, field);

      return withHistory(
        updateStepInSchema(state.schema, targetStepId, (s) => ({ ...s, fields: newFields }))
      );
    }

    case 'REMOVE_FIELD': {
      const { fieldId, stepId } = action.payload;
      const targetStepId = stepId || state.activeStepId;
      const step = findStep(state, targetStepId);
      if (!step) return state;

      const newFields = step.fields.filter((f) => f.id !== fieldId);
      const newSelectedFieldId = state.selectedFieldId === fieldId ? null : state.selectedFieldId;

      return {
        ...withHistory(
          updateStepInSchema(state.schema, targetStepId, (s) => ({ ...s, fields: newFields }))
        ),
        selectedFieldId: newSelectedFieldId,
      };
    }

    case 'UPDATE_FIELD': {
      const { fieldId, updates, stepId } = action.payload;
      const targetStepId = stepId || state.activeStepId;
      const step = findStep(state, targetStepId);
      if (!step) return state;

      const fieldIndex = findFieldIndex(step, fieldId);
      if (fieldIndex === -1) return state;

      // Prevent updating immutable fields
      const { id, type, ...allowedUpdates } = updates;

      return withHistory(
        updateStepInSchema(state.schema, targetStepId, (s) => updateFieldInStep(s, fieldId, allowedUpdates))
      );
    }

    case 'REORDER_FIELDS': {
      const { fieldIds, stepId } = action.payload;
      const targetStepId = stepId || state.activeStepId;
      const step = findStep(state, targetStepId);
      if (!step) return state;

      // Create a map for quick lookup
      const fieldMap = new Map(step.fields.map((f) => [f.id, f]));
      const newFields = fieldIds.map((id) => fieldMap.get(id)!).filter(Boolean);

      return withHistory(
        updateStepInSchema(state.schema, targetStepId, (s) => ({ ...s, fields: newFields }))
      );
    }

    case 'MOVE_FIELD_BETWEEN_STEPS': {
      const { fieldId, fromStepId, toStepId, index } = action.payload;

      const fromStep = findStep(state, fromStepId);
      const toStep = findStep(state, toStepId);
      if (!fromStep || !toStep) return state;

      const fieldIndex = findFieldIndex(fromStep, fieldId);
      if (fieldIndex === -1) return state;

      const [field] = fromStep.fields.splice(fieldIndex, 1);
      const newFromFields = [...fromStep.fields];
      const newToFields = [...toStep.fields];
      newToFields.splice(index, 0, field);

      const newSchema = {
        ...state.schema,
        steps: state.schema.steps.map((step) => {
          if (step.id === fromStepId) return { ...step, fields: newFromFields };
          if (step.id === toStepId) return { ...step, fields: newToFields };
          return step;
        }),
        updatedAt: new Date().toISOString(),
        version: state.schema.version + 1,
      };

      return addToHistory(state, newSchema);
    }

    case 'DUPLICATE_FIELD': {
      const { fieldId, stepId } = action.payload;
      const targetStepId = stepId || state.activeStepId;
      const step = findStep(state, targetStepId);
      if (!step) return state;

      const fieldIndex = findFieldIndex(step, fieldId);
      if (fieldIndex === -1) return state;

      const originalField = step.fields[fieldIndex];
      const duplicatedField: FieldConfig = {
        ...originalField,
        id: generateFieldId(originalField.type),
        name: `${originalField.name}_copy`,
      };

      const newFields = [...step.fields];
      newFields.splice(fieldIndex + 1, 0, duplicatedField);

      return withHistory(
        updateStepInSchema(state.schema, targetStepId, (s) => ({ ...s, fields: newFields }))
      );
    }

    // ----------------------------------------
    // Step Actions
    // ----------------------------------------
    case 'ADD_STEP': {
      const { title, index } = action.payload;
      const newStep: FormStep = {
        id: generateStepId(),
        title: title || `Step ${state.schema.steps.length + 1}`,
        description: '',
        fields: [],
      };

      const newSteps = [...state.schema.steps];
      const insertIndex = index !== undefined ? index : newSteps.length;
      newSteps.splice(insertIndex, 0, newStep);

      return withHistory({
        ...state.schema,
        steps: newSteps,
        updatedAt: new Date().toISOString(),
        version: state.schema.version + 1,
      });
    }

    case 'REMOVE_STEP': {
      const { stepId } = action.payload;
      if (state.schema.steps.length <= 1) return state; // Prevent removing last step

      const newSteps = state.schema.steps.filter((s) => s.id !== stepId);
      let newActiveStepId = state.activeStepId;

      // If we're removing the active step, select the previous or next step
      if (state.activeStepId === stepId) {
        const removedIndex = state.schema.steps.findIndex((s) => s.id === stepId);
        newActiveStepId = newSteps[Math.min(removedIndex, newSteps.length - 1)]?.id || '';
      }

      return {
        ...withHistory({
          ...state.schema,
          steps: newSteps,
          updatedAt: new Date().toISOString(),
          version: state.schema.version + 1,
        }),
        activeStepId: newActiveStepId,
        selectedFieldId: null,
      };
    }

    case 'UPDATE_STEP': {
      const { stepId, updates } = action.payload;
      return withHistory(
        updateStepInSchema(state.schema, stepId, (step) => ({ ...step, ...updates }))
      );
    }

    case 'REORDER_STEPS': {
      const { stepIds } = action.payload;
      const stepMap = new Map(state.schema.steps.map((s) => [s.id, s]));
      const newSteps = stepIds.map((id) => stepMap.get(id)!).filter(Boolean);

      return withHistory({
        ...state.schema,
        steps: newSteps,
        updatedAt: new Date().toISOString(),
        version: state.schema.version + 1,
      });
    }

    case 'DUPLICATE_STEP': {
      const { stepId } = action.payload;
      const step = findStep(state, stepId);
      if (!step) return state;

      const duplicatedStep: FormStep = {
        ...step,
        id: generateStepId(),
        title: `${step.title} (Copy)`,
        fields: step.fields.map((f): FieldConfig => {
          const newField = { ...f };
          newField.id = generateFieldId(f.type);
          newField.name = `${f.name}_copy`;
          return newField;
        }),
      };

      const stepIndex = state.schema.steps.findIndex((s) => s.id === stepId);
      const newSteps = [...state.schema.steps];
      newSteps.splice(stepIndex + 1, 0, duplicatedStep);

      return withHistory({
        ...state.schema,
        steps: newSteps,
        updatedAt: new Date().toISOString(),
        version: state.schema.version + 1,
      });
    }

    case 'SET_ACTIVE_STEP': {
      const { stepId } = action.payload;
      const step = findStep(state, stepId);
      if (!step) return state;

      return {
        ...state,
        activeStepId: stepId,
        selectedFieldId: null,
      };
    }

    // ----------------------------------------
    // Selection & Mode
    // ----------------------------------------
    case 'SELECT_FIELD': {
      return {
        ...state,
        selectedFieldId: action.payload.fieldId,
      };
    }

    case 'TOGGLE_PREVIEW': {
      return {
        ...state,
        isPreviewMode: action.payload,
        selectedFieldId: action.payload ? null : state.selectedFieldId,
      };
    }

    // ----------------------------------------
    // Form Settings
    // ----------------------------------------
    case 'SET_FORM_SETTINGS': {
      return withHistory({
        ...state.schema,
        settings: { ...state.schema.settings, ...action.payload },
        updatedAt: new Date().toISOString(),
        version: state.schema.version + 1,
      });
    }

    case 'SET_FORM_TITLE': {
      return withHistory({
        ...state.schema,
        title: action.payload,
        updatedAt: new Date().toISOString(),
        version: state.schema.version + 1,
      });
    }

    case 'SET_FORM_DESCRIPTION': {
      return withHistory({
        ...state.schema,
        description: action.payload,
        updatedAt: new Date().toISOString(),
        version: state.schema.version + 1,
      });
    }

    // ----------------------------------------
    // Schema Loading
    // ----------------------------------------
    case 'LOAD_SCHEMA': {
      const { payload } = action;
      const newState = {
        ...state,
        schema: payload,
        selectedFieldId: null,
        activeStepId: payload.steps[0]?.id || '',
        isPreviewMode: false,
        history: [state.schema],
        historyIndex: 0,
      };
      return newState;
    }

    // ----------------------------------------
    // History
    // ----------------------------------------
    case 'UNDO': {
      if (state.historyIndex < 0) return state;

      const previousSchema = state.history[state.historyIndex];
      return {
        ...state,
        schema: previousSchema,
        historyIndex: state.historyIndex - 1,
        selectedFieldId: null,
      };
    }

    case 'REDO': {
      if (state.historyIndex >= state.history.length - 1) return state;

      const nextSchema = state.history[state.historyIndex + 1];
      return {
        ...state,
        schema: nextSchema,
        historyIndex: state.historyIndex + 1,
        selectedFieldId: null,
      };
    }

    case 'RESET_HISTORY': {
      return {
        ...state,
        history: [state.schema],
        historyIndex: 0,
      };
    }

    case 'CLEAR_HISTORY': {
      return {
        ...state,
        history: [],
        historyIndex: -1,
      };
    }

    // ----------------------------------------
    // Reset
    // ----------------------------------------
    case 'RESET': {
      return initialState;
    }

    default:
      return state;
  }
}

// ============================================
// Selectors
// ============================================

export function getActiveStep(state: FormBuilderState): FormStep | undefined {
  return state.schema.steps.find((s) => s.id === state.activeStepId);
}

export function getSelectedField(state: FormBuilderState): FieldConfig | undefined {
  if (!state.selectedFieldId) return undefined;
  return getActiveStep(state)?.fields.find((f) => f.id === state.selectedFieldId);
}

export function canUndo(state: FormBuilderState): boolean {
  return state.historyIndex >= 0;
}

export function canRedo(state: FormBuilderState): boolean {
  return state.historyIndex < state.history.length - 1;
}

export function isDirty(state: FormBuilderState): boolean {
  return state.history.length > 0;
}