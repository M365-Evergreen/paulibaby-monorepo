import React from 'react';
import styles from './Header.module.css';
//import {AdminHeader} from '@paulibaby/ui';  
import type { HeaderProps } from './Header.types';

const Header: React.FC<HeaderProps> = ({ title, actions, children }) => {
  return (
   <>
     <header className={styles.header}>
        <div className={styles.headerContent}>
       <h1 className={styles.headerTitle}>{title}</h1>
{/* <Header /> */}
       {actions && <div className={styles.headerActions}>{actions}</div>}
       {children}
       </div>
     </header>
   </>
  );
};

export default Header;