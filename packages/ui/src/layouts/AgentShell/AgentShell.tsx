import React from 'react';
import styles from './AgentShell.module.css';

const AgentShell = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className={styles['agent-shell']}>
   
      <main>{children}</main>
    </div>
  );
};

export default AgentShell;