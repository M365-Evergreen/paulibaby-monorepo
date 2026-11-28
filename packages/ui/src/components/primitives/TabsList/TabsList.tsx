import React from 'react';
import styles from './TabsList.module.css';
import type { TabsListProps } from './component.types';

export const TabsList: React.FC<TabsListProps> = ({ className, children, ...props }) => {
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')} role="tablist" {...props}>
      {children}
    </div>
  );
};

export default TabsList;
