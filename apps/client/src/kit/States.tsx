import { t, type CharacterId } from '@roomate/content';
import { RotateCw } from '../ui/icons/index.ts';
import { cx } from '../ui/cx.ts';
import { Button } from './Button.tsx';
import { Portrait } from './Portrait.tsx';
import { Spinner } from './Spinner.tsx';
import styles from './States.module.css';

export interface EmptyStateProps {
  /** Whose reaction this is: the player's own raccoon, or a flatmate. */
  readonly characterId: CharacterId;
  /** One line, in the raccoon's voice or about him: what is not here yet. */
  readonly title: string;
  /** How it gets filled, if the line does not already say. */
  readonly detail?: string | undefined;
  /** The way to fill it, when there is one. */
  readonly action?: { readonly label: string; readonly onClick: () => void } | undefined;
  readonly testId?: string | undefined;
}

/**
 * Nothing here yet: a raccoon and one line. Not a card, not an icon in a
 * tile; it stands straight on the screen's own ground.
 */
export function EmptyState({
  characterId,
  title,
  detail,
  action,
  testId,
}: EmptyStateProps): React.JSX.Element {
  return (
    <div className={styles.state} data-testid={testId}>
      <Portrait characterId={characterId} cut="body" size="m" />
      <div className={styles.words}>
        <p className={styles.title}>{title}</p>
        {detail === undefined ? null : <p className={styles.detail}>{detail}</p>}
        {action === undefined ? null : (
          <div className={styles.action}>
            <Button onClick={action.onClick}>{action.label}</Button>
          </div>
        )}
      </div>
    </div>
  );
}

export interface ErrorStateProps {
  /** What failed, in the player's words. Never a code. */
  readonly title: string;
  readonly detail?: string | undefined;
  readonly onRetry: () => void;
  /** The retry is running: the button waits instead of pressing twice. */
  readonly retrying?: boolean;
  readonly retryLabel?: string | undefined;
  /** Whose problem it is drawn as. Left out, the words stand alone. */
  readonly characterId?: CharacterId | undefined;
  readonly testId?: string | undefined;
}

/** Something failed: a friendly line and a way to try again. Always both. */
export function ErrorState({
  title,
  detail,
  onRetry,
  retrying = false,
  retryLabel,
  characterId,
  testId,
}: ErrorStateProps): React.JSX.Element {
  return (
    <div className={styles.state} role="alert" data-testid={testId}>
      {characterId === undefined ? null : (
        <Portrait characterId={characterId} cut="body" size="m" />
      )}
      <div className={styles.words}>
        <p className={styles.title}>{title}</p>
        {detail === undefined ? null : <p className={styles.detail}>{detail}</p>}
        <div className={styles.action}>
          <Button icon={RotateCw} onClick={onRetry} loading={retrying}>
            {retryLabel ?? t('kit.error.retry')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface LoadingStateProps {
  /** What is on its way: "Finding your flat". */
  readonly label: string;
  readonly testId?: string | undefined;
}

/** A wait with its reason beside it. */
export function LoadingState({ label, testId }: LoadingStateProps): React.JSX.Element {
  return (
    <div className={styles.waiting} data-testid={testId}>
      <Spinner size="l" label={label} />
      <p className={styles.detail} aria-hidden="true">
        {label}
      </p>
    </div>
  );
}

export interface SkeletonProps {
  /** Any CSS length. Defaults to the width of its container. */
  readonly width?: string | undefined;
  readonly height?: string | undefined;
  readonly round?: boolean;
}

/** The shape of something still loading, so the page does not jump. */
export function Skeleton({ width, height, round = false }: SkeletonProps): React.JSX.Element {
  return (
    <span
      className={cx(styles.skeleton, round && styles.skeletonRound)}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
