import type {
  TreeNavigationConfig,
  TreeNavigationItem,
  TreeNavigationItemId,
  TreeNavigationProps,
} from '@paulibaby/ui';

export interface SidebarProps
  extends Omit<TreeNavigationProps, 'items'> {
  /** Site-specific navigation items. Defaults to this app's treeNav.json. */
  items?: TreeNavigationItem[];
}

export type { TreeNavigationConfig, TreeNavigationItem, TreeNavigationItemId };
