import React from 'react';
import styles from './Text.module.css';
import type { TextProps } from './component.types';

const Text: React.FC<TextProps> = (props) => {
  return (
    <div className={styles.root}>
<label>
  {props.children}
</label>
    </div>
  );
};

export default Text;
