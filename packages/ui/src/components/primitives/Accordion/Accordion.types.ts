import type { ReactNode, HTMLAttributes, ButtonHTMLAttributes } from 'react';

export interface AccordionProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export interface AccordionHeaderProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export interface AccordionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
}
