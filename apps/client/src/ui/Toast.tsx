import { t } from '@roomate/content';
import { useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, X } from './icons/index.ts';
import { cx } from './cx.ts';
import { feedback } from './feedback.ts';
import { vars } from './style.ts';
import { useReducedMotion } from './useReducedMotion.ts';
import { TOAST_LIFETIME_MS, useToasts, type ToastTone } from '../state/toasts.ts';
import styles from './Toast.module.css';

const ICON: Record<ToastTone, React.JSX.Element> = {
  info: <Info size={18} strokeWidth={2.6} />,
  success: <CircleCheck size={18} strokeWidth={2.6} />,
  warning: <CircleAlert size={18} strokeWidth={2.6} />,
};

/** How many a player can read at once. Older ones are dropped from view. */
const MAX_VISIBLE = 3;

/** Must match the leave animation in Toast.module.css. */
const EXIT_MS = 200;

/** How far a swipe has to travel before letting go dismisses the toast. */
const SWIPE_PX = 56;

export interface ToastProps {
  readonly message: string;
  readonly tone?: ToastTone;
  /**
   * Draws the countdown bar and lets the toast be swiped away. Passed by
   * ToastHost; left out when a toast is shown by hand, as in the gallery.
   */
  readonly lifetimeMs?: number;
  readonly onDismiss?: (() => void) | undefined;
  /** Plays the leave animation instead of the arrive one. */
  readonly leaving?: boolean;
}

/** One confirmation line. Usually rendered by ToastHost, not by hand. */
export function Toast({
  message,
  tone = 'info',
  lifetimeMs,
  onDismiss,
  leaving = false,
}: ToastProps): React.JSX.Element {
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState(0);
  const start = useRef<number | null>(null);

  const swipeable = onDismiss !== undefined;

  const end = (): void => {
    if (start.current === null) return;
    start.current = null;
    if (Math.abs(offset) >= SWIPE_PX) {
      onDismiss?.();
      return;
    }
    setOffset(0);
  };

  return (
    <div
      className={cx(styles.toast, styles[tone], leaving && styles.leaving)}
      role="status"
      style={vars(
        {
          '--toast-life': `${String(lifetimeMs ?? TOAST_LIFETIME_MS)}ms`,
          '--toast-drag': `${String(offset)}px`,
        },
        // A toast being dragged must not fight the drag with a transition.
        start.current === null ? undefined : { transition: 'none' },
      )}
      onPointerDown={
        swipeable
          ? (event) => {
              start.current = event.clientX;
            }
          : undefined
      }
      onPointerMove={
        swipeable
          ? (event) => {
              if (start.current === null) return;
              setOffset(event.clientX - start.current);
            }
          : undefined
      }
      onPointerUp={swipeable ? end : undefined}
      onPointerCancel={swipeable ? end : undefined}
    >
      <span className={styles.icon} aria-hidden="true">
        {ICON[tone]}
      </span>
      <span className={styles.message}>{message}</span>
      {swipeable ? (
        <button
          type="button"
          className={styles.close}
          onClick={() => {
            onDismiss?.();
          }}
          aria-label={t('kit.toast.dismiss')}
        >
          <X size={16} strokeWidth={3} />
        </button>
      ) : null}
      {lifetimeMs === undefined ? null : (
        /*
         * The visible clock. A toast that disappears on its own should show
         * that it is about to: without this the dismissal looks like a
         * glitch. Reduced motion gets a full static bar instead of a
         * draining one, so the shape still reads.
         */
        <span
          className={cx(styles.timer, reduced && styles.timerStill)}
          aria-hidden="true"
          data-testid="toast-timer"
        />
      )}
    </div>
  );
}

interface Slot {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
  readonly leaving: boolean;
}

/**
 * Mounted once by the shell; renders whatever the toast store holds.
 *
 * The store drops a toast the instant its life runs out, which would make it
 * vanish between two frames, so the host keeps its own mirror: a removed
 * toast is marked leaving, plays its exit, and only then goes. At most three
 * are on screen; a fourth queues behind them rather than filling the phone.
 */
export function ToastHost(): React.JSX.Element | null {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  const [slots, setSlots] = useState<readonly Slot[]>([]);
  const announced = useRef(new Set<number>());

  useEffect(() => {
    const live = toasts.slice(-MAX_VISIBLE);

    for (const toast of live) {
      if (announced.current.has(toast.id)) continue;
      announced.current.add(toast.id);
      feedback('toast');
    }

    setSlots((current) => {
      const next: Slot[] = live.map((toast) => ({ ...toast, leaving: false }));
      // Anything the store has forgotten but we are still showing: let it out.
      const going = current.filter(
        (slot) => !live.some((toast) => toast.id === slot.id) && !slot.leaving,
      );
      for (const slot of going) next.push({ ...slot, leaving: true });
      const keptLeaving = current.filter(
        (slot) => slot.leaving && !next.some((s) => s.id === slot.id),
      );
      return [...next, ...keptLeaving].sort((a, b) => a.id - b.id);
    });

    if (toasts.length === 0) announced.current.clear();
  }, [toasts]);

  useEffect(() => {
    if (!slots.some((slot) => slot.leaving)) return;
    const timer = window.setTimeout(() => {
      setSlots((current) => current.filter((slot) => !slot.leaving));
    }, EXIT_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [slots]);

  if (slots.length === 0) return null;

  return (
    <div className={styles.host} aria-live="polite" data-testid="toast-host">
      {slots.map((slot) => (
        <Toast
          key={slot.id}
          message={slot.message}
          tone={slot.tone}
          leaving={slot.leaving}
          lifetimeMs={TOAST_LIFETIME_MS}
          onDismiss={() => {
            dismiss(slot.id);
          }}
        />
      ))}
    </div>
  );
}
