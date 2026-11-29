import { PublicHeader } from '@paulibaby/ui/layouts';
import { GlobalNavigation } from '@paulibaby/ui';
import { ThemeDesigner } from '@paulibaby/theme-designer';
import HtmlToMarkdown from "./components/HtmlToMarkdown";
import styles from "./index.module.css";
const navItems = [
  { id: '1', label: 'Home', href: '/' },
  { id: '2', label: 'Tools', href: '/tools' },
  { id: '3', label: 'Publish', href: '/publish' },
  { id: '4', label: 'Agent', href: '/agent' },
];
export default function App() {
  return (
    <main className={styles['tool-panel']}>
      <header>
        <GlobalNavigation items={navItems} />
      </header>
      <div className={styles['tool-stack']}>
        <HtmlToMarkdown />
        <ThemeDesigner />
      </div>
    </main>
  );
}
