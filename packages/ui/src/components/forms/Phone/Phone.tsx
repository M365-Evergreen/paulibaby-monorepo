import React from 'react';
import styles from './Phone.module.css';
import type { PhoneProps } from './component.types';

const Phone: React.FC<PhoneProps> = (props) => {
  return (
    <div className={styles.root}>
 <Phone
  className={styles.root}
  {...props}
/>
    </div>
  );
};

export default Phone;
