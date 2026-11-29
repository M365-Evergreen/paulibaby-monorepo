import { type FC } from 'react';
import { FormBuilder } from '@paulibaby/ui';
import type { FormBuilderProps } from './Forms/Forms.types';
import styles from './Forms/Forms.module.css';

export interface FormsProps extends FormBuilderProps {}

/**
 * Forms dashboard view — rendered by AppShell when the "Forms" sidebar
 * item is selected. Hosts the drag-and-drop form builder from
 * @paulibaby/ui (packages/ui/src/builders/form-builder).
 */
const Forms: FC<FormsProps> = (props) => (
  <div className={styles.formsContainer}>
    <FormBuilder
      {...props}
      style={{ height: '100%', minHeight: 0, ...props.style }}
      onSave={(schema) => {
        // TODO: persist the schema (API/D1); logged for now.
        console.log('Form saved:', schema);
        props.onSave?.(schema);
      }}
    />
  </div>
);

export function FormsEditor(props: FormsProps) {
  return <Forms {...props} />;
}

export default Forms;
