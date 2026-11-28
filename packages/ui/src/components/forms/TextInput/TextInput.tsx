import React from 'react';
import styles from './TextInput.module.css';
import type { TextInputProps } from './component.types';

const TextInput: React.FC<TextInputProps> = (props) => {
  return (
    <div className={styles.root}>
<input
  className={styles.root}
  {...props}
/>
    </div>
  );
};

export default TextInput;
