import HtmlToMarkdown from "./components/HtmlToMarkdown";
import styles from "./index.module.css";
export default function App() {
  return (
    <div className={styles.tool-panel}>
      <HtmlToMarkdown />
    </div>
  );
}
