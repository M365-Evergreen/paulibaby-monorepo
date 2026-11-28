import React from 'react';
import styles from './AgentShell.module.css';

import type { AgentShellProps } from './AgentShell.types';

const AgentShell = ({ title, children }: AgentShellProps) => {
  return (
    <div className={styles['agent-shell']}>
   
      {title && <h1>{title}</h1>}
      <main>{children}</main>
    </div>
  );
};

export default AgentShell;