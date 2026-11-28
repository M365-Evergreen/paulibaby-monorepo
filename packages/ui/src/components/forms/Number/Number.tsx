import React from 'react';
import styles from './Number.module.css';
import type { NumberProps } from './component.types';

const Number: React.FC<NumberProps> = (props) => {
  return (
    <div className={styles.root}>
    <Number
      className={styles.root}
      {...props}
    />  {/* TODO: implement Number */}
    </div>
  );
};

export default Number;
