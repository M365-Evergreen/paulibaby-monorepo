import type { TreeNavigationItem } from '@paulibaby/ui';

/**
 * IDs of the views rendered in the main content area.
 * Each sidebar item id maps to a dashboard component in AppShell.
 */
export type NavItemId = 'home' | 'forms' | 'documents' | 'settings';

/**
 * Sidebar navigation tree for the admin app.
 * `href` is kept for semantics/accessibility; actual view switching is
 * state-driven via AppShell (onNavigate prevents default navigation).
 */
export const navItems: TreeNavigationItem[] = [
  { id: 'home', label: 'Home', icon: 'home', href: '/' },
  { id: 'forms', label: 'Forms', icon: 'chart', href: '/forms' },
  { id: 'documents', label: 'Documents', icon: 'folder', href: '/documents' },
  { id: 'settings', label: 'Settings', icon: 'settings', href: '/settings' },
];
