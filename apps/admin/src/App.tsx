import React from 'react';
import AppShell from './layout/AppShell';  

const App: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <AppShell>{children}</AppShell>;
};

export default App;