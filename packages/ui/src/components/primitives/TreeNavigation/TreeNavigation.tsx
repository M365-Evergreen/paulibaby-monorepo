import type { FC } from 'react';

import styles from './TreeNavigation.module.css';
import { TreeNavigationItemComponent } from './TreeNavigationItem';
import type { TreeNavigationItem, TreeNavigationProps } from './types';

export const TreeNavigation: FC<TreeNavigationProps> = ({
  items,
  activeItemId,
  ariaLabel = 'Navigation',
  onNavigate,
  className
}) => {
  const visibleItems = items.filter((item) => !item.hidden);
  const rootClassName = [styles.navigation, className].filter(Boolean).join(' ');

  return (
    <nav className={rootClassName} aria-label={ariaLabel}>
      <ul className={styles.tree} role="tree" aria-label={ariaLabel}>
        {visibleItems.map((item: TreeNavigationItem) => (
          <TreeNavigationItemComponent
            key={item.id}
            item={item}
            activeItemId={activeItemId}
            onNavigate={onNavigate}
            level={1}
          />
        ))}
      </ul>
    </nav>
  );
};
export default TreeNavigation;