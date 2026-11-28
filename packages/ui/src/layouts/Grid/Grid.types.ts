import type { ReactNode } from 'react';

export interface GridProps {
  children: ReactNode;
  columns?: number;
  gap?: number;
  rowGap?: number;
  columnGap?: number;
  templateColumns?: string;
  templateRows?: string;
  autoFlow?: string;
}