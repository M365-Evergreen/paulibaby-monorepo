import {Button} from '@paulibaby/ui/src/components';
import { TreeNavigationItem } from '@paulibaby/ui/src/components/primitives/TreeNavigation/types';


export interface SidebarProps {
  items: SidebarItem[];
}
export type SidebarItem = TreeNavigationItem;