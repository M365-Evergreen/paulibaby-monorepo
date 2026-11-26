export type TreeNavigationItemId = string;

export interface TreeNavigationItem {
  /** Unique identifier for the item. */
  id: TreeNavigationItemId;

  /** Text displayed to the user. */
  label: string;

  /** Optional URL or application route. */
  href?: string;

  /** Optional icon identifier rendered or mapped by the consuming site. */
  icon?: string;

  /** Child navigation items. */
  children?: TreeNavigationItem[];

  /** Whether this branch should initially be expanded. */
  defaultExpanded?: boolean;

  /** Accessible label when the visible label needs more context. */
  ariaLabel?: string;

  /** Hide an item without changing the source array. */
  hidden?: boolean;

  /** Arbitrary data available to the consuming application. */
  metadata?: Record<string, unknown>;
}

export interface TreeNavigationConfig {
  items: TreeNavigationItem[];
}

export interface TreeNavigationProps {
  items: TreeNavigationItem[];
  activeItemId?: TreeNavigationItemId;
  ariaLabel?: string;
  onNavigate?: (item: TreeNavigationItem) => boolean | void;
  className?: string;
}
