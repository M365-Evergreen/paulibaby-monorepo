import React from 'react';
import styles from './EmailAddress.module.css';
import type { EmailAddressProps } from './component.types';

const EmailAddress: React.FC<EmailAddressProps> = (props) => {
  return (
    <div className={styles.root}>
      <EmailAddress
        className={styles.root}
        {...props}
      />  
    </div>
  );
};

export default EmailAddress;
