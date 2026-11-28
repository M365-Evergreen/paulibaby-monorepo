import type { ReactNode } from 'react';
import type { AdminHeaderProps } from '@paulibaby/ui';

export interface HeaderProps extends AdminHeaderProps {
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
}