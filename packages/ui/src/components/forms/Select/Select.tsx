import React from 'react';
import styles from './Select.module.css';
import type { SelectProps } from './component.types';

const Select: React.FC<SelectProps> = (props) => {
  return (
    <div className={styles.root}>
<Select
  className={styles.root}
  {...props}
  isRequired={props.isRequired}
>
  {props.options?.map((option) => (
    <option key={option.value} value={option.value}>
      {option.label}
    </option>
  ))}
</Select>
    </div>
  );
};

export default Select;
