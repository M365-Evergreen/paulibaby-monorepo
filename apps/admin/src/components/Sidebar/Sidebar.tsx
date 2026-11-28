import type { SidebarItem } from './Sidebar.types';
import items from './treeNav.json';
import { TreeNavigation } from '@paulibaby/ui';

import styles from './Sidebar.module.css';

const sidebarItems: SidebarItem[] = items.items;

export default function AdminSidebar() {
  return <main className={styles.sidebar}>
    <TreeNavigation items={sidebarItems} />
  </main>;
}
