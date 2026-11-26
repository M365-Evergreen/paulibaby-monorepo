import type { FC } from 'react';
import styles from './Home.module.css';

export const Home: FC = () => {
  return (
    <div className={styles.home}>
      <h1 className={styles.title}>Home</h1>
    </div>
  );
};

export default Home;