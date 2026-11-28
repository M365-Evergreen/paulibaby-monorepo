import React from "react";
import Header from "../PublicHeader/PublicHeader";
import styles from "./BuilderShell.module.css";
import type { BuilderShellProps } from "./BuilderShell.types";

export const BuilderShell: React.FC<BuilderShellProps> = ({ title, children }) => {
  return (
    <div className={styles.BuilderShell}>
      <Header />
      <main className={styles.main ?? ""}>
        {title && <h1>{title}</h1>}
        {children}
      </main>
    </div>
  );
};

export default BuilderShell;
