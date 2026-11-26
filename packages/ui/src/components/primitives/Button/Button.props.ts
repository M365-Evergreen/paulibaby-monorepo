export interface ButtonProps {
  variant?: "primary" | "secondary";

  size?: "small" | "medium" | "large";

  disabled?: boolean;

  showIcon?: boolean;

  label?: string;
  onClick?: () => void;
  className?: string;
}
