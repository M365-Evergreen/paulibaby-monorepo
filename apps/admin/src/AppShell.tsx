import { useState, type FC } from 'react';
import Forms from './components/dashboard/Forms';
import type { TreeNavigationItemId } from '@paulibaby/ui';

import Header from './components/layout/Header';
import TreeNav from './components/layout/TreeNav';
import Documents from './components/dashboard/Documents';
import Home from './components/dashboard/Home';
//import Reports from './components/dashboard/Reports';
import Settings from './components/dashboard/Settings';
import { navItems, type NavItemId } from './config/navigation';
import styles from './AppShell.module.css';

/** Maps each sidebar item id to the dashboard component shown in main content. */
const views: Record<NavItemId, FC> = {
  home: Home,
  forms: Forms,
  documents: Documents,
  settings: Settings,
};

export default function AppShell() {
  const [activeId, setActiveId] = useState<TreeNavigationItemId>('home');
  const ActiveView = views[activeId as NavItemId] ?? Home;

  return (
    <div className={styles.appShell}>
      <Header />
      <div className={styles.body}>
        <TreeNav items={navItems} activeItemId={activeId} onSelect={setActiveId} />
        <main className={styles.mainContent}>
          <ActiveView />
        </main>
      </div>
    </div>
  );
}
