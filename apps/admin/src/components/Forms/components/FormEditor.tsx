import { FormBuilder, useFormBuilder } from '@paulibaby/ui';

const FormEditor: React.FC = () => {
  const formBuilder = useFormBuilder();

  return (
    <FormBuilder {...formBuilder} />
  );
};

export default FormEditor;