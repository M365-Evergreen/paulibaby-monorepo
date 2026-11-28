import styles from './Header.module.css';

export default function AdminHeader() {
  return (
    <header className={styles.header}>
      <span className={styles.headerTitle}>Admin</span>
    </header>
  );
}
