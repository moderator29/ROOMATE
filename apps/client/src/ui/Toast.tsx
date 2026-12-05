import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { cx } from './cx.ts';
import { useToasts, type ToastTone } from '../state/toasts.ts';
import styles from './Toast.module.css';

const ICON: Record<ToastTone, React.JSX.Element> = {
  info: <Info size={18} strokeWidth={2.6} />,
  success: <CircleCheck size={18} strokeWidth={2.6} />,
  warning: <CircleAlert size={18} strokeWidth={2.6} />,
};

export interface ToastProps {
  readonly message: string;
  readonly tone?: ToastTone;
}

/** One confirmation line. Usually rendered by ToastHost, not by hand. */
export function Toast({ message, tone = 'info' }: ToastProps): React.JSX.Element {
  return (
    <div className={cx(styles.toast, styles[tone])} role="status">
      <span className={styles.icon} aria-hidden="true">
        {ICON[tone]}
      </span>
      {message}
    </div>
  );
}

/** Mounted once by the shell; renders whatever the toast store holds. */
export function ToastHost(): React.JSX.Element | null {
  const toasts = useToasts((s) => s.toasts);
  if (toasts.length === 0) return null;

  return (
    <div className={styles.host} aria-live="polite" data-testid="toast-host">
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} tone={toast.tone} />
      ))}
    </div>
  );
}
