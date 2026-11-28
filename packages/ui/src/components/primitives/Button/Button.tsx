// Generated from Figma: button:Button
import styles from './Button.module.css';
import { SearchIcon } from 'lucide-react';

import type { ButtonProps } from './Button.props';

export function Button({
  variant = 'primary',
  size = 'medium',
  disabled = false,
  showIcon = true,
  label = 'Button',
  onClick,
  className,
}: ButtonProps) {
  return (
    <button
      type="button"
      className={[styles.button, className].filter(Boolean).join(' ')}
      data-variant={variant}
      data-size={size}
      disabled={disabled}
      onClick={onClick}
    >
      {showIcon && <SearchIcon className={styles.iconSearch} aria-hidden="true" />}
      <span className={styles.label}>{label}</span>
    </button>
  );
}

export default Button;
