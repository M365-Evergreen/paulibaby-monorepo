import React from 'react';
import { FormBuilder, useFormBuilder } from '@paulibaby/ui';
import type { FormBuilderProps } from '@paulibaby/ui';
const FormEditor: React.FC<FormBuilderProps> = (props) => {
  const formBuilder = useFormBuilder();
const formBuilderProps = { ...formBuilder, ...props };
  return (
    <FormBuilder {...formBuilderProps} />
  );
};

export default FormEditor;