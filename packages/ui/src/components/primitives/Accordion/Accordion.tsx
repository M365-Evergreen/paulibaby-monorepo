import React from 'react';
import styles from './Accordion.module.css';
import type { AccordionProps } from './Accordion.types';

export const Accordion: React.FC<AccordionProps> = ({ children, className, ...props }) => {
  return (
    <div className={[styles.accordion, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  );
};

export default Accordion;
