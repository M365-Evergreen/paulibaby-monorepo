import { type FC, type KeyboardEvent, type MouseEvent, useState } from 'react';

import styles from './TreeNavigation.module.css';
import type { TreeNavigationItem } from './types';

interface TreeNavigationItemComponentProps {
  item: TreeNavigationItem;
  activeItemId?: string;
  onNavigate?: (item: TreeNavigationItem) => boolean | void;
  level: number;
}

export const TreeNavigationItemComponent: FC<TreeNavigationItemComponentProps> = ({
  item,
  activeItemId,
  onNavigate,
  level
}) => {
  const [isExpanded, setIsExpanded] = useState(item.defaultExpanded ?? false);
  const children = item.children?.filter((child) => !child.hidden) ?? [];
  const hasChildren = children.length > 0;
  const isActive = activeItemId === item.id;

  const toggleExpanded = () => setIsExpanded((current) => !current);

  const handleNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (onNavigate?.(item) === true) {
      event.preventDefault();
    }
  };

  const handleLabelKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!hasChildren) return;

    if (event.key === 'ArrowRight' && !isExpanded) {
      event.preventDefault();
      setIsExpanded(true);
    }

    if (event.key === 'ArrowLeft' && isExpanded) {
      event.preventDefault();
      setIsExpanded(false);
    }
  };

  const itemClassName = [styles.item, isActive ? styles.active : '']
    .filter(Boolean)
    .join(' ');

  return (
    <li
      className={styles.treeItem}
      role="treeitem"
      aria-level={level}
      aria-expanded={hasChildren ? isExpanded : undefined}
      aria-selected={isActive}
    >
      <div className={itemClassName}>
        {hasChildren ? (
          <button
            type="button"
            className={styles.expandButton}
            aria-label={isExpanded ? `Collapse ${item.label}` : `Expand ${item.label}`}
            aria-expanded={isExpanded}
            onClick={toggleExpanded}
          >
            <span
              className={[styles.chevron, isExpanded ? styles.chevronExpanded : '']
                .filter(Boolean)
                .join(' ')}
              aria-hidden="true"
            />
          </button>
        ) : (
          <span className={styles.expandPlaceholder} aria-hidden="true" />
        )}

        {item.href ? (
          <a
            href={item.href}
            className={styles.link}
            aria-label={item.ariaLabel}
            aria-current={isActive ? 'page' : undefined}
            onClick={handleNavigation}
          >
            {item.label}
          </a>
        ) : (
          <button
            type="button"
            className={styles.labelButton}
            aria-label={item.ariaLabel}
            onClick={hasChildren ? toggleExpanded : undefined}
            onKeyDown={handleLabelKeyDown}
          >
            {item.label}
          </button>
        )}
      </div>

      {hasChildren && isExpanded && (
        <ul className={styles.group} role="group">
          {children.map((child) => (
            <TreeNavigationItemComponent
              key={child.id}
              item={child}
              activeItemId={activeItemId}
              onNavigate={onNavigate}
              level={level + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
};
