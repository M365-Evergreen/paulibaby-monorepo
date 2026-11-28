import type { ReactNode, HTMLAttributes } from 'react';

export interface CarouselProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  items?: ReactNode[];
}
