import { t } from '@roomate/content';
import { DoorClosed, PlugZap, Users, Wrench } from '../ui/icons/index.ts';
import type { ReactNode } from 'react';
import { Button, NightCity } from '../ui/index.ts';
import styles from './ErrorScreen.module.css';

export type ErrorKind = 'roomNotFound' | 'roomFull' | 'offline' | 'crash';

interface Copy {
  readonly title: string;
  readonly line: string;
  readonly icon: ReactNode;
  readonly retry: string;
}

const COPY: Record<ErrorKind, Copy> = {
  roomNotFound: {
    title: t('error.roomNotFound.title'),
    line: t('error.roomNotFound.line'),
    icon: <DoorClosed size={28} strokeWidth={2} className="art" />,
    retry: t('error.action.retry'),
  },
  roomFull: {
    title: t('error.roomFull.title'),
    line: t('error.roomFull.line'),
    icon: <Users size={28} strokeWidth={2} className="art" />,
    retry: t('error.action.retry'),
  },
  offline: {
    title: t('error.offline.title'),
    line: t('error.offline.line'),
    icon: <PlugZap size={28} strokeWidth={2} className="art" />,
    retry: t('error.action.reconnect'),
  },
  crash: {
    title: t('error.crash.title'),
    line: t('error.crash.line'),
    icon: <Wrench size={28} strokeWidth={2} className="art" />,
    retry: t('error.action.reload'),
  },
};

export interface ErrorScreenProps {
  readonly kind: ErrorKind;
  readonly onRetry: () => void;
  /** Usually "back to the title". Leave it out for a retry-only screen. */
  readonly onBack?: (() => void) | undefined;
  /** Shows the spinner on the retry button while the attempt is in flight. */
  readonly retrying?: boolean;
}

/**
 * One friendly failure screen for every way joining can go wrong
 * (FRONTEND-INVENTORY 1.9): the flat behind a deep scrim, one float with
 * the trouble's glyph in coral (colour is meaning), two short lines, the
 * retry as the one light key and the way back beside it.
 */
export function ErrorScreen({
  kind,
  onRetry,
  onBack,
  retrying = false,
}: ErrorScreenProps): React.JSX.Element {
  const copy = COPY[kind];

  return (
    <div className={styles.error} data-testid="error-screen">
      <NightCity />
      <span className={styles.scrim} aria-hidden="true" />
      <div className={styles.card} role="alert">
        <span className={styles.badge} aria-hidden="true">
          {copy.icon}
        </span>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.line}>{copy.line}</p>
        <div className={styles.actions}>
          {onBack ? (
            <Button variant="secondary" onClick={onBack}>
              {t('error.action.back')}
            </Button>
          ) : null}
          <Button onClick={onRetry} loading={retrying} testId="retry-button">
            {copy.retry}
          </Button>
        </div>
      </div>
    </div>
  );
}
