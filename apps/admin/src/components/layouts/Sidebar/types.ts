import type {
  TreeNavigationConfig,
  TreeNavigationItem,
  TreeNavigationItemId,
} from '@paulibaby/ui';

export type SidebarModeId = 'chat' | 'workspace' | (string & {});

export interface SidebarModeOption {
  id: SidebarModeId;
  label: string;
}

export interface SidebarQuickItem {
  id: string;
  label: string;
  icon?: string;
  href?: string;
}

export interface SidebarConversationItem {
  id: string;
  title: string;
  updatedAt?: string;
}

export interface SidebarUserProfile {
  name: string;
  badge?: string;
  subtitle?: string;
  avatarUrl?: string;
}

export interface SidebarProps {
  /** Application title shown in the sidebar header. */
  title?: string;
  /** Controlled collapsed state for icon-rail mode. */
  collapsed?: boolean;
  /** Initial collapsed state when uncontrolled. */
  defaultCollapsed?: boolean;
  /** Callback invoked when collapse/expand is toggled. */
  onToggleCollapse?: (collapsed: boolean) => void;
  /** Segmented mode options rendered below the header. */
  modes?: SidebarModeOption[];
  /** Currently active segmented mode ID. */
  activeMode?: SidebarModeId;
  /** Callback invoked when the user switches modes. */
  onModeChange?: (modeId: SidebarModeId) => void;
  /** Label for the primary new-thread action button. */
  newActionLabel?: string;
  /** Callback invoked when the user clicks + New or Compose. */
  onNewChat?: () => void;
  /** Callback invoked when the user clicks the quick app-switcher button. */
  onOpenAppSwitcher?: () => void;
  /** Site-specific navigation items. Defaults to this app's treeNav.json. */
  items?: TreeNavigationItem[];
  /** Active navigation item ID. */
  activeItemId?: TreeNavigationItemId;
  /** Accessible label for the primary navigation landmark. */
  ariaLabel?: string;
  /** Navigation callback. Return true to prevent default link navigation. */
  onNavigate?: (item: TreeNavigationItem) => boolean | void;
  /** Pinned quick-access items. */
  pinnedItems?: SidebarQuickItem[];
  /** Project shortcuts. */
  projects?: SidebarQuickItem[];
  /** Recent conversation entries. */
  recentConversations?: SidebarConversationItem[];
  /** Currently selected conversation ID. */
  activeConversationId?: string;
  /** Callback invoked when a pinned item is selected. */
  onSelectPinned?: (item: SidebarQuickItem) => void;
  /** Callback invoked when a project item is selected. */
  onSelectProject?: (item: SidebarQuickItem) => void;
  /** Callback invoked when a recent conversation is selected. */
  onSelectConversation?: (conversationId: string) => void;
  /** Sticky footer user/workspace identity. */
  user?: SidebarUserProfile;
  /** Callback invoked when the settings trigger is clicked. */
  onOpenSettings?: () => void;
  /** Optional additional class name for the root <aside>. */
  className?: string;
}

export type { TreeNavigationConfig, TreeNavigationItem, TreeNavigationItemId };
