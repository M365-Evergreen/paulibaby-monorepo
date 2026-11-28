import React, { type ReactNode } from "react";
import Header from "./PublicHeader/PublicHeader";
import styles from "./AppShell.module.css";

export interface AppShellProps {
  title?: string;
  children?: ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ title, children }) => {
  return (
    <div className={styles.appShell}>
      <Header />
      <main className={styles.main ?? ""}>
        {title && <h1>{title}</h1>}
        {children}
      </main>
    </div>
  );
};

export default AppShell;
