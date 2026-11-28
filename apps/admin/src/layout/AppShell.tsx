import styles from './AppShell.module.css';
import Header from '../layout/Header/Header';
import Sidebar from '../layout/Sidebar/Sidebar';
const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className={styles.appShell}>
      <Header />
      <div className={styles.contentWrapper}>
        <Sidebar />
        <main className={styles.mainContent}>

       {children}

        </main>
      </div>
    </div>
  );
};

export default AppShell;