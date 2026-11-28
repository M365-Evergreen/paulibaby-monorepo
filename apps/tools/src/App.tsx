import {PublicHeader} from '@paulibaby/ui/layouts';
import {GlobalNavigation, Header} from '@paulibaby/ui';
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
      <Header>
        <GlobalNavigation items={navItems}></GlobalNavigation>
      </Header>
      <HtmlToMarkdown />
    </main>
  );
}
