import React from 'react';
import {PublicHeader} from '@paulibaby/ui';
import {GlobalNavigation} from '@paulibaby/ui';

const navItems = [
  { id: '1', label: 'Home', href: '/' },
  { id: '2', label: 'Tools', href: '/tools' },
  { id: '3', label: 'Publish', href: '/publish' },
  { id: '4', label: 'Agent', href: '/agent' },
];

const Header: React.FC<{children?: React.ReactNode}> = ({children}) => {
  return (
    <Header>
      <GlobalNavigation items={navItems} />
      {children}
    </Header>
    
  );
};


export default Header;