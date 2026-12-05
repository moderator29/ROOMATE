import { DoorClosed, PlugZap, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, NightCity } from '../ui/index.ts';
import styles from './ErrorScreen.module.css';

export type ErrorKind = 'roomNotFound' | 'roomFull' | 'offline';

interface Copy {
  readonly title: string;
  readonly line: string;
  readonly icon: ReactNode;
  readonly retry: string;
}

const COPY: Record<ErrorKind, Copy> = {
  roomNotFound: {
    title: 'No flat at that code',
    line: 'Check the four letters with whoever sent them, then try the door again.',
    icon: <DoorClosed size={38} strokeWidth={2.2} />,
    retry: 'Try again',
  },
  roomFull: {
    title: 'The flat is full',
    line: 'Four raccoons is the legal limit. Wait for someone to leave, or start your own.',
    icon: <Users size={38} strokeWidth={2.2} />,
    retry: 'Try again',
  },
  offline: {
    title: "Can't reach the flat",
    line: 'The connection dropped. Your raccoon is fine; the wire is not.',
    icon: <PlugZap size={38} strokeWidth={2.2} />,
    retry: 'Reconnect',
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

/** One friendly failure screen for every way joining can go wrong. */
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
      <div className={styles.card} role="alert">
        <span className={styles.badge} aria-hidden="true">
          {copy.icon}
        </span>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.line}>{copy.line}</p>
        <div className={styles.actions}>
          {onBack ? (
            <Button variant="secondary" onClick={onBack}>
              Back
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
