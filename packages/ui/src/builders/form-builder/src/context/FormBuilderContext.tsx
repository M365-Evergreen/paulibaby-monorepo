/**
 * Form Builder Context - React Context provider for form builder state
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
} from 'react';
import type { ReactNode } from 'react';
import type { FormSchema, FormStep, FieldConfig, FormSettings, FormValues, FormErrors } from '../types';
import { formBuilderReducer, initialState } from './FormBuilderReducer';
import type { FormBuilderState, FormBuilderAction } from './FormBuilderReducer';

// Validation functions - imported directly to avoid circular deps
import { validateField as validateFieldUtil, validateStep as validateStepUtil, validateForm as validateFormUtil } from '../utils/validation';

// ============================================
// Context Types
// ============================================

interface FormBuilderContextValue {
  state: FormBuilderState;
  dispatch: React.Dispatch<FormBuilderAction>;

  // Field actions
  addField: (field: FieldConfig, stepId?: string, index?: number) => void;
  removeField: (fieldId: string, stepId?: string) => void;
  updateField: (fieldId: string, updates: Partial<FieldConfig>, stepId?: string) => void;
  reorderFields: (fieldIds: string[], stepId?: string) => void;
  moveFieldBetweenSteps: (fieldId: string, fromStepId: string, toStepId: string, index: number) => void;
  duplicateField: (fieldId: string, stepId?: string) => void;

  // Step actions
  addStep: (title?: string, index?: number) => void;
  removeStep: (stepId: string) => void;
  updateStep: (stepId: string, updates: Partial<FormStep>) => void;
  reorderSteps: (stepIds: string[]) => void;
  duplicateStep: (stepId: string) => void;
  setActiveStep: (stepId: string) => void;

  // Selection & Mode
  selectField: (fieldId: string | null) => void;
  togglePreview: (isPreview: boolean) => void;
  isPreviewMode: boolean;

  // Form settings
  setFormSettings: (settings: Partial<FormSettings>) => void;
  setFormTitle: (title: string) => void;
  setFormDescription: (description: string) => void;

  // Schema
  loadSchema: (schema: FormSchema) => void;
  exportSchema: () => FormSchema;

  // History
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;

  // Form runtime (for preview/consumer)
  formValues: FormValues;
  formErrors: FormErrors;
  setFieldValue: (name: string, value: unknown) => void;
  setFieldError: (name: string, error: string) => void;
  validateField: (name: string, value: unknown) => string | null;
  validateStep: (stepIndex: number) => boolean;
  validateAll: () => boolean;
  resetForm: () => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
}

// ============================================
// Context Creation
// ============================================

const FormBuilderContext = createContext<FormBuilderContextValue | null>(null);

// ============================================
// Provider Component
// ============================================

interface FormBuilderProviderProps {
  children: ReactNode;
  initialSchema?: FormSchema;
  onSchemaChange?: (schema: FormSchema) => void;
  onSave?: (schema: FormSchema) => void;
}

export function FormBuilderProvider({
  children,
  initialSchema,
  onSchemaChange,
  onSave: _onSave,
}: FormBuilderProviderProps) {
  const [state, dispatch] = useReducer(formBuilderReducer, initialState, (initState) => {
    if (initialSchema) {
      return formBuilderReducer(initState, { type: 'LOAD_SCHEMA', payload: initialSchema });
    }
    return initState;
  });

  // Notify on schema change
  React.useEffect(() => {
    if (onSchemaChange) {
      onSchemaChange(state.schema);
    }
  }, [state.schema, onSchemaChange]);

  // ============================================
  // Action Creators
  // ============================================

  const addField = useCallback((field: FieldConfig, stepId?: string, index?: number) => {
    dispatch({ type: 'ADD_FIELD', payload: { field, stepId, index } });
  }, []);

  const removeField = useCallback((fieldId: string, stepId?: string) => {
    dispatch({ type: 'REMOVE_FIELD', payload: { fieldId, stepId } });
  }, []);

  const updateField = useCallback((fieldId: string, updates: Partial<FieldConfig>, stepId?: string) => {
    dispatch({ type: 'UPDATE_FIELD', payload: { fieldId, updates, stepId } });
  }, []);

  const reorderFields = useCallback((fieldIds: string[], stepId?: string) => {
    dispatch({ type: 'REORDER_FIELDS', payload: { fieldIds, stepId } });
  }, []);

  const moveFieldBetweenSteps = useCallback(
    (fieldId: string, fromStepId: string, toStepId: string, index: number) => {
      dispatch({ type: 'MOVE_FIELD_BETWEEN_STEPS', payload: { fieldId, fromStepId, toStepId, index } });
    },
    []
  );

  const duplicateField = useCallback((fieldId: string, stepId?: string) => {
    dispatch({ type: 'DUPLICATE_FIELD', payload: { fieldId, stepId } });
  }, []);

  const addStep = useCallback((title?: string, index?: number) => {
    dispatch({ type: 'ADD_STEP', payload: { title, index } });
  }, []);

  const removeStep = useCallback((stepId: string) => {
    dispatch({ type: 'REMOVE_STEP', payload: { stepId } });
  }, []);

  const updateStep = useCallback((stepId: string, updates: Partial<FormStep>) => {
    dispatch({ type: 'UPDATE_STEP', payload: { stepId, updates } });
  }, []);

  const reorderSteps = useCallback((stepIds: string[]) => {
    dispatch({ type: 'REORDER_STEPS', payload: { stepIds } });
  }, []);

  const duplicateStep = useCallback((stepId: string) => {
    dispatch({ type: 'DUPLICATE_STEP', payload: { stepId } });
  }, []);

  const setActiveStep = useCallback((stepId: string) => {
    dispatch({ type: 'SET_ACTIVE_STEP', payload: { stepId } });
  }, []);

  const selectField = useCallback((fieldId: string | null) => {
    dispatch({ type: 'SELECT_FIELD', payload: { fieldId } });
  }, []);

  const togglePreview = useCallback((isPreview: boolean) => {
    dispatch({ type: 'TOGGLE_PREVIEW', payload: isPreview });
  }, []);

  const setFormSettings = useCallback((settings: Partial<FormSettings>) => {
    dispatch({ type: 'SET_FORM_SETTINGS', payload: settings });
  }, []);

  const setFormTitle = useCallback((title: string) => {
    dispatch({ type: 'SET_FORM_TITLE', payload: title });
  }, []);

  const setFormDescription = useCallback((description: string) => {
    dispatch({ type: 'SET_FORM_DESCRIPTION', payload: description });
  }, []);

  const loadSchema = useCallback((schema: FormSchema) => {
    dispatch({ type: 'LOAD_SCHEMA', payload: schema });
  }, []);

  const exportSchema = useCallback((): FormSchema => {
    return state.schema;
  }, [state.schema]);

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
  }, []);

  // ============================================
  // Form Runtime (for preview/consumer)
  // ============================================

  const [formValues, setFormValuesState] = React.useState<FormValues>({});
  const [formErrors, setFormErrorsState] = React.useState<FormErrors>({});
  const [currentStepIndex, setCurrentStepIndex] = React.useState(0);

  const setFieldValue = useCallback((name: string, value: unknown) => {
    setFormValuesState((prev) => ({ ...prev, [name]: value }));
    // Clear error on change
    setFormErrorsState((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const setFieldError = useCallback((name: string, error: string) => {
    setFormErrorsState((prev) => ({ ...prev, [name]: error }));
  }, []);

  const validateField = useCallback((name: string, value: unknown): string | null => {
    const field = state.schema.steps.flatMap((s) => s.fields).find((f) => f.name === name);
    if (!field) return null;

    const result = validateFieldUtil(value, field);
    if (!result.isValid && result.error) {
      setFieldError(name, result.error);
      return result.error;
    }
    return null;
  }, [state.schema, setFieldError]);

  const validateStep = useCallback((stepIndex: number): boolean => {
    const step = state.schema.steps[stepIndex];
    if (!step) return true;

    const result = validateStepUtil(formValues, step.fields);
    if (!result.isValid) {
      setFormErrorsState((prev) => ({ ...prev, ...result.errors }));
    }
    return result.isValid;
  }, [state.schema, formValues]);

  const validateAll = useCallback((): boolean => {
    const allFields = state.schema.steps.flatMap((s) => s.fields);
    const result = validateFormUtil(formValues, allFields);
    if (!result.isValid) {
      setFormErrorsState((prev) => ({ ...prev, ...result.errors }));
    }
    return result.isValid;
  }, [state.schema, formValues]);

  const resetForm = useCallback(() => {
    setFormValuesState({});
    setFormErrorsState({});
    setCurrentStepIndex(0);
  }, []);

  const nextStep = useCallback(() => {
    if (currentStepIndex < state.schema.steps.length - 1) {
      if (validateStep(currentStepIndex)) {
        setCurrentStepIndex((prev) => prev + 1);
      }
    }
  }, [currentStepIndex, state.schema.steps.length, validateStep]);

  const prevStep = useCallback(() => {
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goToStep = useCallback((index: number) => {
    if (index >= 0 && index < state.schema.steps.length) {
      setCurrentStepIndex(index);
    }
  }, [state.schema.steps.length]);

  // ============================================
  // Computed Values
  // ============================================

  const canUndo = state.historyIndex >= 0;
  const canRedo = state.historyIndex < state.history.length - 1;

  // ============================================
  // Context Value
  // ============================================

  const value = useMemo<FormBuilderContextValue>(
    () => ({
      state,
      dispatch,
      // Field actions
      addField,
      removeField,
      updateField,
      reorderFields,
      moveFieldBetweenSteps,
      duplicateField,
      // Step actions
      addStep,
      removeStep,
      updateStep,
      reorderSteps,
      duplicateStep,
      setActiveStep,
      // Selection & Mode
      selectField,
      togglePreview,
      isPreviewMode: state.isPreviewMode,
      // Form settings
      setFormSettings,
      setFormTitle,
      setFormDescription,
      // Schema
      loadSchema,
      exportSchema,
      // History
      undo,
      redo,
      canUndo,
      canRedo,
      // Form runtime
      formValues,
      formErrors,
      setFieldValue,
      setFieldError,
      validateField,
      validateStep,
      validateAll,
      resetForm,
      nextStep,
      prevStep,
      goToStep,
    }),
    [
      state,
      addField,
      removeField,
      updateField,
      reorderFields,
      moveFieldBetweenSteps,
      duplicateField,
      addStep,
      removeStep,
      updateStep,
      reorderSteps,
      duplicateStep,
      setActiveStep,
      selectField,
      togglePreview,
      setFormSettings,
      setFormTitle,
      setFormDescription,
      loadSchema,
      exportSchema,
      undo,
      redo,
      canUndo,
      canRedo,
      formValues,
      formErrors,
      setFieldValue,
      setFieldError,
      validateField,
      validateStep,
      validateAll,
      resetForm,
      nextStep,
      prevStep,
      goToStep,
    ]
  );

  return <FormBuilderContext.Provider value={value}>{children}</FormBuilderContext.Provider>;
}

// ============================================
// Hook
// ============================================

export function useFormBuilder(): FormBuilderContextValue {
  const context = useContext(FormBuilderContext);
  if (!context) {
    throw new Error('useFormBuilder must be used within a FormBuilderProvider');
  }
  return context;
}

// ============================================
// Selector Hooks
// ============================================

export function useFormBuilderState(): FormBuilderState {
  const { state } = useFormBuilder();
  return state;
}

export function useFormBuilderSchema(): FormSchema {
  const { state } = useFormBuilder();
  return state.schema;
}

export function useFormBuilderActions() {
  const {
    addField,
    removeField,
    updateField,
    reorderFields,
    moveFieldBetweenSteps,
    duplicateField,
    addStep,
    removeStep,
    updateStep,
    reorderSteps,
    duplicateStep,
    setActiveStep,
    selectField,
    togglePreview,
    setFormSettings,
    setFormTitle,
    setFormDescription,
    loadSchema,
    exportSchema,
    undo,
    redo,
    canUndo,
    canRedo,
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

  return {
    addField,
    removeField,
    updateField,
    reorderFields,
    moveFieldBetweenSteps,
    duplicateField,
    addStep,
    removeStep,
    updateStep,
    reorderSteps,
    duplicateStep,
    setActiveStep,
    selectField,
    togglePreview,
    setFormSettings,
    setFormTitle,
    setFormDescription,
    loadSchema,
    exportSchema,
    undo,
    redo,
    canUndo,
    canRedo,
    setFieldValue,
    setFieldError,
    validateField,
    validateStep,
    validateAll,
    resetForm,
    nextStep,
    prevStep,
    goToStep,
  };
}

export function useSelectedField(): FieldConfig | undefined {
  const { state } = useFormBuilder();
  if (!state.selectedFieldId) return undefined;
  const activeStep = state.schema.steps.find((s) => s.id === state.activeStepId);
  return activeStep?.fields.find((f) => f.id === state.selectedFieldId);
}

export function useActiveStep(): FormStep | undefined {
  const { state } = useFormBuilder();
  return state.schema.steps.find((s) => s.id === state.activeStepId);
}

export function useFormValues(): FormValues {
  const { formValues } = useFormBuilder();
  return formValues;
}

export function useFormErrors(): FormErrors {
  const { formErrors } = useFormBuilder();
  return formErrors;
}

export function useIsPreviewMode(): boolean {
  const { state } = useFormBuilder();
  return state.isPreviewMode;
}

export function useCurrentStepIndex(): number {
  const { state } = useFormBuilder();
  return state.schema.steps.findIndex((s) => s.id === state.activeStepId);
}