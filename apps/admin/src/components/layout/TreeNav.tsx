import { TreeNavigation } from '@paulibaby/ui';
import type { TreeNavigationItem, TreeNavigationItemId } from '@paulibaby/ui';

import styles from './TreeNav.module.css';

export interface TreeNavProps {
  items: TreeNavigationItem[];
  activeItemId?: TreeNavigationItemId;
  /** Called when a nav item is clicked; the app switches the main content view. */
  onSelect?: (id: TreeNavigationItemId) => void;
}

/**
 * Sidebar tree navigation. Selection is state-driven (no router): the
 * onNavigate handler reports the item id upward and prevents the default
 * href navigation.
 */
export default function TreeNav({ items, activeItemId, onSelect }: TreeNavProps) {
  return (
    <aside className={styles.sidebar} aria-label="Admin sidebar">
      <TreeNavigation
        items={items}
        activeItemId={activeItemId}
        ariaLabel="Admin navigation"
        onNavigate={(item) => {
          onSelect?.(item.id);
          return true;
        }}
      />
    </aside>
  );
}
