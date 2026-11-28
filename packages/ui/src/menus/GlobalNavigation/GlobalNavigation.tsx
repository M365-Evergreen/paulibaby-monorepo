import React from 'react';
import styles from './GlobalNavigation.module.css';
import type { GlobalNavigationProps } from './GlobalNavigation.types';

const GlobalNavigation: React.FC<GlobalNavigationProps> = ({ items }) => {
  return (
    <nav className={styles.globalNavigation}>
    <ul>
      {items.map(item => (
        <li key={item.id}>
          {item.href ? <a href={item.href}>{item.label}</a> : item.label}
          {item.children && <GlobalNavigation items={item.children} />}
        </li>
      ))}
    </ul>
    </nav>
  );
};

export default GlobalNavigation;