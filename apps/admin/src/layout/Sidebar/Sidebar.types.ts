export interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export interface SidebarItem {
  id: string;
  label: string;
  href: string;
  icon: string;
  hidden: boolean;
  children: SidebarItem[];
}