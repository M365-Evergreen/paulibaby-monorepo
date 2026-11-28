import styles from './Container.module.css';
import type { ContainerProps } from './Container.types';

export function Container({ children, variant }: ContainerProps) {
    return <div className={`${styles.container} ${variant ? styles[variant] : ''}`}>{children}</div>;
}

export default Container;