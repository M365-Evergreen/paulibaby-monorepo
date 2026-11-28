import { Outlet } from "react-router-dom";
import styles from "./AppShell.module.css";
import SiteHeader from "./Header/Header";

export function Layout() {
  return (
    <div className={styles.appShell}>
      <SiteHeader />
      <main className={styles.mainContent ?? styles.appShell} style={{ paddingBottom: "110px" }}>
        <div className={styles.contentContainer ?? ""}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default Layout;
