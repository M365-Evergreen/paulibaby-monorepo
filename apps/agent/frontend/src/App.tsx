import { useEffect, useState } from 'react';
import { Sidebar, type TreeNavigationItem } from './components/Sidebar';
import defaultTreeNav from './components/Sidebar/treeNav.json';

function findItemByHref(
  items: TreeNavigationItem[],
  pathname: string
): TreeNavigationItem | undefined {
  for (const item of items) {
    if (item.href === pathname) return item;
    if (item.children?.length) {
      const match = findItemByHref(item.children, pathname);
      if (match) return match;
    }
  }
  return undefined;
}

function findItemById(
  items: TreeNavigationItem[],
  id: string
): TreeNavigationItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children?.length) {
      const match = findItemById(item.children, id);
      if (match) return match;
    }
  }
  return undefined;
}

const navItems: TreeNavigationItem[] = defaultTreeNav.items;

export default function App() {
  const [activeItemId, setActiveItemId] = useState<string>(() => {
    const matched = findItemByHref(navItems, window.location.pathname);
    return matched?.id ?? navItems[0]?.id ?? '';
  });

  useEffect(() => {
    const handlePopState = () => {
      const matched = findItemByHref(navItems, window.location.pathname);
      if (matched) setActiveItemId(matched.id);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (item: TreeNavigationItem) => {
    setActiveItemId(item.id);
    if (item.href && item.href !== window.location.pathname) {
      window.history.pushState(null, '', item.href);
    }
    return true;
  };

  const activeItem = findItemById(navItems, activeItemId);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar
        items={navItems}
        activeItemId={activeItemId}
        onNavigate={handleNavigate}
      />
      <main style={{ flex: 1, padding: '1.5rem' }}>
        <h1>{activeItem?.label ?? 'Agent'}</h1>
      </main>
    </div>
  );
}
