export type NavigationItem = {
  id: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
  children?: NavigationItem[];
  isAuthRequired?: boolean;
};

export type NavigationItems = NavigationItem[];

export function loadNavigationItems(): NavigationItems {
  // Implement the logic to load navigation items here
  return [];
}
