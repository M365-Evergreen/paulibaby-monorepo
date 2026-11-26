import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {TreeNavigation} from '@paulibaby/ui/src/components';
import styles from './Sidebar.module.css';
import items from './treeNav.json';
import { SidebarItem } from './types';
import { Button } from '@paulibaby/ui/src/components';



const buttonLabel = "Click me";
type SidebarProps = {
  items: SidebarItem[];
};
function Sidebar({ items }: SidebarProps) {
  return (
    <div className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
      <TreeNavigation
      items={items} />
      </div>
    </div>
  );
}

    
export default Sidebar;