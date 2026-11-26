import type { FC } from 'react';
import { TreeNavigation, type TreeNavigationConfig } from '@paulibaby/ui';

import styles from './Sidebar.module.css';
import defaultTreeNav from './treeNav.json';
import type { SidebarProps } from './types';

const defaultConfig: TreeNavigationConfig = defaultTreeNav;

export const Sidebar: FC<SidebarProps> = ({
  items = defaultConfig.items,
  activeItemId,
  ariaLabel = 'Agent navigation',
  onNavigate,
  className,
}) => {
  const rootClassName = [styles.sidebar, className].filter(Boolean).join(' ');

  return (
    <aside className={rootClassName}>
      <TreeNavigation
        items={items}
        activeItemId={activeItemId}
        ariaLabel={ariaLabel}
        onNavigate={onNavigate}
      />
    </aside>
  );
};

export default Sidebar;
