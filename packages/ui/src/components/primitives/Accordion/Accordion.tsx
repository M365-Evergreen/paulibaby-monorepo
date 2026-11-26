import React, { ReactNode } from 'react';

type AccordionProps = { children?: ReactNode };

export function Accordion({ children }: AccordionProps) {
  return <div>{children}</div>;
}

export default Accordion;
