import { t } from '@roomate/content';
import type { IconComponent } from '../ui/icons/index.ts';
import { CircleAlert, CircleCheck, Info, Sparkles, TriangleAlert, X } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { Button } from './Button.tsx';
import { Icon } from './Icon.tsx';
import { IconButton } from './IconButton.tsx';
import styles from './Toast.module.css';

export type ToastTone = 'info' | 'ok' | 'warn' | 'bad' | 'earned';

const MARK: Readonly<Record<ToastTone, IconComponent>> = {
  info: Info,
  ok: CircleCheck,
  warn: TriangleAlert,
  bad: CircleAlert,
  earned: Sparkles,
};

export interface ToastProps {
  /** What happened, in a few words. */
  readonly title: string;
  readonly detail?: string | undefined;
  readonly tone?: ToastTone;
  /** One way to act on it: "Undo", "Wear it". */
  readonly action?: { readonly label: string; readonly onClick: () => void } | undefined;
  readonly onDismiss?: (() => void) | undefined;
  /** Plays the leave instead of the arrive. */
  readonly leaving?: boolean;
  readonly testId?: string | undefined;
}

/**
 * One line of news, always on ink so it reads over the game and over a
 * daylight screen alike. Trouble is announced at once; the rest politely.
 */
export function Toast({
  title,
  detail,
  tone = 'info',
  action,
  onDismiss,
  leaving = false,
  testId,
}: ToastProps): React.JSX.Element {
  const urgent = tone === 'bad' || tone === 'warn';
  return (
    <div
      className={cx(styles.toast, styles[tone], leaving && styles.leaving)}
      role={urgent ? 'alert' : 'status'}
      data-rm="ink"
      data-testid={testId}
    >
      <Icon icon={MARK[tone]} size="l" className={styles.mark} />
      <div className={styles.words}>
        <p className={styles.title}>{title}</p>
        {detail === undefined ? null : <p className={styles.detail}>{detail}</p>}
      </div>
      {action === undefined ? null : (
        <Button variant="quiet" size="s" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
      {onDismiss === undefined ? null : (
        <IconButton
          icon={X}
          label={t('kit.toast.dismiss')}
          size="s"
          onClick={onDismiss}
          feedback="none"
        />
      )}
    </div>
  );
}

export interface ToastStackProps {
  readonly children: React.ReactNode;
}

/**
 * Where toasts stand: along the top, under the notch, out of the thumbs'
 * way. Fixed, and it lets every press through that does not land on a toast.
 */
export function ToastStack({ children }: ToastStackProps): React.JSX.Element {
  return <div className={styles.stack}>{children}</div>;
}
