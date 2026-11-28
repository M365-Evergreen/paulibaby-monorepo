import React from 'react';
import type { AccordionButtonProps } from './Accordion.types';
import styles from './Accordion.module.css';

export const AccordionButton: React.FC<AccordionButtonProps> = ({ children, className, ...props }) => {
  return (
    <button type="button" className={[styles.button, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </button>
  );
};

export default AccordionButton;
