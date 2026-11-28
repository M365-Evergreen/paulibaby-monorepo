import React from 'react';
import styles from './PublicHeader.module.css';
import type { GlobalNavigationProps } from '../../menus/GlobalNavigation/GlobalNavigation.types';
import GlobalNavigation from '../../menus/GlobalNavigation/GlobalNavigation';

export interface HeaderProps {
  items?: GlobalNavigationProps['items'];
}

export const PublicHeader: React.FC<HeaderProps> = ({ items }) => {
  const navigationItems = items ?? [
    { id: '1', label: 'Home', href: '/' },
    { id: '2', label: 'Tools', href: '/tools' },
    { id: '3', label: 'Publish', href: '/publish' },
    { id: '4', label: 'Agent', href: '/agent' },
  ];
  return (
    <header className={styles.header}>
      <GlobalNavigation items={navigationItems} />
    </header>
  );
};

export default PublicHeader;
