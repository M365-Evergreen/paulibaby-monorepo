import HtmlToMarkdown from "./components/HtmlToMarkdown";
import styles from "./index.module.css";
export default function App() {
  return (
    <main className={styles['tool-panel']}>
      <HtmlToMarkdown />
    </main>
  );
}
