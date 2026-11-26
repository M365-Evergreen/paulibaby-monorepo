export interface ToastProps {
 variant?: 'success' | 'error' | 'info';
 message?: string;
 onClose?: () => void;
 icon?: React.ReactNode;
}