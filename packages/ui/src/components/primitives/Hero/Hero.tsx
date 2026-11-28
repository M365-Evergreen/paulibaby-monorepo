import React from 'react';
import styles from './Hero.module.css';
import type { HeroProps } from './Hero.types';

export const Hero: React.FC<HeroProps> = ({ title, subtitle, children, className, ...props }) => {
  return (
    <div className={[styles.hero, className].filter(Boolean).join(' ')} {...props}>
      {title && <h1 className={styles.title}>{title}</h1>}
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      {children}
    </div>
  );
};

export default Hero;
