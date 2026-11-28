import React from 'react';
import styles from './TextArea.module.css';
import type { TextAreaProps } from './component.types';

const TextArea: React.FC<TextAreaProps> = (props) => {
  return (
    <div className={styles.textArea}>
<TextArea
  className={styles.textArea}
  {...props}
/>
    </div>
  );
};

export default TextArea;
