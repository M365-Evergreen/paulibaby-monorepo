import {
  useId,
  useState,
  type FC,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  Bot,
  ChevronDown,
  ChevronRight,
  Code2,
  FileText,
  Folder,
  FolderKanban,
  LayoutGrid,
  Library,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Plus,
  Search,
  Settings,
  Sparkles,
  SquarePen,
  Terminal,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { TreeNavigationConfig, TreeNavigationItem } from '@paulibaby/ui';

import styles from './Sidebar.module.css';
import defaultTreeNav from './treeNav.json';
import type {
  SidebarConversationItem,
  SidebarModeOption,
  SidebarProps,
  SidebarQuickItem,
  SidebarUserProfile,
} from './types';

const defaultConfig: TreeNavigationConfig = defaultTreeNav;

const DEFAULT_MODES: SidebarModeOption[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'workspace', label: 'Workspace' },
];

const DEFAULT_PINNED: SidebarQuickItem[] = [
  { id: 'pinned-research', label: 'Research assistant', icon: 'sparkles', href: '/' },
  { id: 'pinned-search', label: 'Document search', icon: 'search', href: '/search' },
  { id: 'pinned-r2', label: 'R2 file explorer', icon: 'folder', href: '/documents' },
  { id: 'pinned-mcp', label: 'MCP connections', icon: 'terminal', href: '/tools' },
];

const DEFAULT_PROJECTS: SidebarQuickItem[] = [
  { id: 'project-workspace', label: 'Agent workspace', icon: 'folder', href: '/workspaces' },
  { id: 'project-knowledge', label: 'Knowledge base', icon: 'folder', href: '/documents' },
];

const DEFAULT_RECENT: SidebarConversationItem[] = [
  { id: 'recent-routing', title: 'Cloudflare Worker routing setup' },
  { id: 'recent-r2', title: 'Summarize quarterly R2 storage notes' },
  { id: 'recent-docs', title: 'Draft documentation outline for monorepo' },
];

const DEFAULT_USER: SidebarUserProfile = {
  name: 'Developer',
  badge: 'Workspace',
  subtitle: 'Workers AI · Agent',
};

const ICON_MAP: Record<string, LucideIcon> = {
  'message-square': MessageSquare,
  search: Search,
  library: Library,
  workflow: Workflow,
  plug: Plug,
  bot: Bot,
  'folder-kanban': FolderKanban,
  sparkles: Sparkles,
  terminal: Terminal,
  folder: Folder,
  'file-text': FileText,
  code: Code2,
};

function resolveIcon(name?: string, fallback: LucideIcon = MessageSquare): LucideIcon {
  if (!name) return fallback;
  return ICON_MAP[name] ?? fallback;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const Sidebar: FC<SidebarProps> = ({
  title = 'Paulibaby',
  collapsed,
  defaultCollapsed = false,
  onToggleCollapse,
  modes = DEFAULT_MODES,
  activeMode,
  onModeChange,
  newActionLabel = 'New chat',
  onNewChat,
  onOpenAppSwitcher,
  items = defaultConfig.items,
  activeItemId,
  ariaLabel = 'Primary navigation',
  onNavigate,
  pinnedItems = DEFAULT_PINNED,
  projects = DEFAULT_PROJECTS,
  recentConversations = DEFAULT_RECENT,
  activeConversationId,
  onSelectPinned,
  onSelectProject,
  onSelectConversation,
  user = DEFAULT_USER,
  onOpenSettings,
  className,
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
  const [internalMode, setInternalMode] = useState(modes[0]?.id ?? 'chat');
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});

  const navId = useId();
  const pinnedHeadingId = useId();
  const projectsHeadingId = useId();
  const recentHeadingId = useId();

  const isCollapsed = collapsed ?? internalCollapsed;
  const currentMode = activeMode ?? internalMode;

  const handleToggleCollapse = () => {
    const next = !isCollapsed;
    if (collapsed === undefined) {
      setInternalCollapsed(next);
    }
    onToggleCollapse?.(next);
  };

  const handleModeSelect = (modeId: string) => {
    if (activeMode === undefined) {
      setInternalMode(modeId);
    }
    onModeChange?.(modeId);
  };

  const handleModeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (modes.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % modes.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + modes.length) % modes.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = modes.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const targetMode = modes[nextIndex];
    handleModeSelect(targetMode.id);
    const parent = event.currentTarget.parentElement;
    const buttons = parent?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[nextIndex]?.focus();
  };

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, item: TreeNavigationItem) => {
    const handled = onNavigate?.(item);
    if (handled === true || !item.href) {
      event.preventDefault();
    }
  };

  const toggleBranch = (item: TreeNavigationItem) => {
    setExpandedBranches((prev) => ({
      ...prev,
      [item.id]: !(prev[item.id] ?? item.defaultExpanded ?? false),
    }));
  };

  const renderNavItems = (navItems: TreeNavigationItem[]) => {
    const visibleItems = navItems.filter((item) => !item.hidden);
    return visibleItems.map((item) => {
      const Icon = resolveIcon(item.icon, MessageSquare);
      const isActive = item.id === activeItemId;
      const visibleChildren = item.children?.filter((child) => !child.hidden) ?? [];
      const hasChildren = visibleChildren.length > 0;
      const isBranchExpanded = expandedBranches[item.id] ?? item.defaultExpanded ?? false;

      return (
        <li key={item.id}>
          <div className={styles.navItemRow}>
            <a
              href={item.href ?? '#'}
              className={[styles.navLink, isActive ? styles.navLinkActive : '']
                .filter(Boolean)
                .join(' ')}
              aria-current={isActive ? 'page' : undefined}
              aria-label={isCollapsed ? item.label : item.ariaLabel}
              title={isCollapsed ? item.label : undefined}
              onClick={(event) => handleNavClick(event, item)}
            >
              <Icon size={18} className={styles.navIcon} aria-hidden="true" />
              {!isCollapsed && <span className={styles.navLabel}>{item.label}</span>}
            </a>
            {!isCollapsed && hasChildren && (
              <button
                type="button"
                className={styles.branchToggle}
                aria-expanded={isBranchExpanded}
                aria-label={`${isBranchExpanded ? 'Collapse' : 'Expand'} ${item.label}`}
                onClick={() => toggleBranch(item)}
              >
                {isBranchExpanded ? (
                  <ChevronDown size={14} aria-hidden="true" />
                ) : (
                  <ChevronRight size={14} aria-hidden="true" />
                )}
              </button>
            )}
          </div>
          {!isCollapsed && hasChildren && isBranchExpanded && (
            <ul className={styles.navSubList}>{renderNavItems(visibleChildren)}</ul>
          )}
        </li>
      );
    });
  };

  const rootClassName = [styles.sidebar, className].filter(Boolean).join(' ');

  return (
    <aside
      className={rootClassName}
      data-collapsed={isCollapsed ? 'true' : 'false'}
      aria-label="Workspace sidebar"
    >
      {/* F1: Top Header & Quick Actions */}
      <div className={styles.header}>
        {!isCollapsed && <span className={styles.title}>{title}</span>}
        <div className={styles.headerActions}>
          {!isCollapsed && (
            <>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="App switcher"
                title="App switcher"
                onClick={onOpenAppSwitcher}
              >
                <LayoutGrid size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Compose new thread"
                title="Compose new thread"
                onClick={onNewChat}
              >
                <SquarePen size={18} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            className={styles.iconButton}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!isCollapsed}
            aria-controls={navId}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={handleToggleCollapse}
          >
            {isCollapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* F2: Segmented Mode Switcher */}
      {!isCollapsed && modes.length > 0 && (() => {
        const hasMatchingMode = modes.some((mode) => mode.id === currentMode);
        return (
          <div className={styles.modeWrap}>
            <div
              role="radiogroup"
              aria-label="Workspace mode"
              className={styles.modeSwitcher}
            >
              {modes.map((mode, index) => {
                const isSelected = currentMode === mode.id;
                const isTabbable = isSelected || (!hasMatchingMode && index === 0);
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isTabbable ? 0 : -1}
                    className={[styles.modeButton, isSelected ? styles.modeButtonActive : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => handleModeSelect(mode.id)}
                    onKeyDown={(event) => handleModeKeyDown(event, index)}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* F3: Highlighted + New Action */}
      <div className={styles.newActionWrap}>
        <button
          type="button"
          className={styles.newButton}
          aria-label={isCollapsed ? newActionLabel : undefined}
          title={isCollapsed ? newActionLabel : undefined}
          onClick={onNewChat}
        >
          <span className={styles.newIconBadge} aria-hidden="true">
            <Plus size={14} />
          </span>
          {!isCollapsed && <span>{newActionLabel}</span>}
        </button>
      </div>

      {/* Scrollable Nav + Grouped Sections */}
      <div className={styles.scrollBody}>
        <nav id={navId} aria-label={ariaLabel} className={styles.nav}>
          <ul className={styles.navList}>{renderNavItems(items)}</ul>
        </nav>

        {/* F4: Grouped Sections (Pinned, Projects, Recent) */}
        {!isCollapsed && pinnedItems.length > 0 && (
          <section className={styles.section} aria-labelledby={pinnedHeadingId}>
            <p id={pinnedHeadingId} className={styles.sectionHeading}>
              Pinned
            </p>
            <ul className={styles.sectionList}>
              {pinnedItems.map((item) => {
                const Icon = resolveIcon(item.icon, Sparkles);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={styles.quickItemButton}
                      onClick={() => onSelectPinned?.(item)}
                    >
                      <Icon size={16} className={styles.navIcon} aria-hidden="true" />
                      <span className={styles.quickItemLabel}>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {!isCollapsed && projects.length > 0 && (
          <section className={styles.section} aria-labelledby={projectsHeadingId}>
            <p id={projectsHeadingId} className={styles.sectionHeading}>
              Projects
            </p>
            <ul className={styles.sectionList}>
              {projects.map((project) => {
                const Icon = resolveIcon(project.icon, Folder);
                return (
                  <li key={project.id}>
                    <button
                      type="button"
                      className={styles.quickItemButton}
                      onClick={() => onSelectProject?.(project)}
                    >
                      <Icon size={16} className={styles.navIcon} aria-hidden="true" />
                      <span className={styles.quickItemLabel}>{project.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {!isCollapsed && recentConversations.length > 0 && (
          <section
            className={[styles.section, styles.recentSection].join(' ')}
            aria-labelledby={recentHeadingId}
          >
            <p id={recentHeadingId} className={styles.sectionHeading}>
              Recent
            </p>
            <div className={styles.recentScrollWrap}>
              <ul className={styles.sectionList}>
                {recentConversations.map((conversation) => {
                  const isActive = conversation.id === activeConversationId;
                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        className={[
                          styles.recentButton,
                          isActive ? styles.recentButtonActive : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-current={isActive ? 'true' : undefined}
                        title={conversation.title}
                        onClick={() => onSelectConversation?.(conversation.id)}
                      >
                        <span className={styles.recentTitle}>{conversation.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}
      </div>

      {/* F5: Sticky Bottom Footer */}
      <footer className={styles.footer}>
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className={styles.avatarImg} />
        ) : (
          <div className={styles.avatarInitials} aria-hidden="true">
            {getInitials(user.name)}
          </div>
        )}

        {!isCollapsed && (
          <div className={styles.userMeta}>
            <div className={styles.userTopLine}>
              {user.badge && <span className={styles.userBadge}>{user.badge}</span>}
              <span className={styles.userName}>{user.name}</span>
            </div>
            {user.subtitle && <span className={styles.userSubtitle}>{user.subtitle}</span>}
          </div>
        )}

        <button
          type="button"
          className={styles.iconButton}
          aria-label="Open settings"
          title="Open settings"
          onClick={onOpenSettings}
        >
          <Settings size={18} aria-hidden="true" />
        </button>
      </footer>
    </aside>
  );
};

export default Sidebar;
