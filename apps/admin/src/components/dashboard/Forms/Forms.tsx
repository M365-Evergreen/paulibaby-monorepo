import styles from './Forms.module.css';

const Forms: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className={styles.formsContainer}>
      {children}
    </div>
  );
};

export default Forms;