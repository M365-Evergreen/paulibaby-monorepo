import React from 'react';
import type { AccordionHeaderProps } from './Accordion.types';
import styles from './Accordion.module.css';

export const AccordionHeader: React.FC<AccordionHeaderProps> = ({ children, className, ...props }) => {
  return (
    <div className={[styles.header, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  );
};

export default AccordionHeader;
