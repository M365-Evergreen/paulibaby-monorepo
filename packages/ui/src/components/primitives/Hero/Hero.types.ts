import type { ReactNode, HTMLAttributes } from 'react';

export interface HeroProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
}
