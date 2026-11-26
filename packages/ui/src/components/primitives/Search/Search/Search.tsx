import React, { JSX } from 'react';
import { SearchIcon } from 'lucide-react';
import type { SearchProps } from './Search.props';
import styles from './Search.module.css';

const placeholderText = 'Search';

export function Search({ className, placeholder, newTab=false }: SearchProps) {
  const rootClassName = [styles.root, className]
    .filter(Boolean)
    .join(' ');


  return  React.createElement(
    'div',
    { className: rootClassName },
    React.createElement(
      'div',
      { className: styles.inputContent },
      React.createElement(SearchIcon, {
        className: styles.iconlyLightSearch,
        'aria-hidden': 'true'
      }),
      React.createElement(
        'div',
        { className: styles.inputContent2 },
        React.createElement('span', { className: styles.search }, placeholder ?? placeholderText),
        newTab !== undefined && newTab !== false ? React.createElement('span', { className: styles.newTab }, 'New Tab') : null
      )
    )
  );
}