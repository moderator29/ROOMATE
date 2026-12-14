/**
 * A failure with a way out of it.
 *
 * `CLAUDE.md` section 6: every failure has a friendly message and a retry.
 * Until now the kit had the wait (`LoadingState`) and the honest nothing
 * (`EmptyState`) but not the third of the trio, so every screen that could
 * fail drew its own card out of a panel, an icon and a button — four of
 * them, four slightly different apologies.
 *
 * It is the same furniture as `EmptyState` on purpose: a failure is a kind
 * of nothing-here, and a player meeting one should recognise the shape.
 * What it adds is the retry, and the retry's own waiting state — pressing
 * "Try again" has to look like something, or it gets pressed four times.
 */

import type { ReactNode } from 'react';
import { CircleAlert } from './icons/index.ts';
import { Button } from './Button.tsx';
import { EmptyState } from './EmptyState.tsx';

export interface FailureStateProps {
  /** What did not work, in a few plain words: "That did not load". */
  readonly title: string;
  /** What it means for the player, and what they can do. One short line. */
  readonly line: string;
  /** Runs the thing again. Leave it out when there is nothing to retry. */
  readonly onRetry?: (() => void) | undefined;
  /** "Try again" unless the retry has a better name: "Reconnect". */
  readonly retryLabel?: string;
  /** The retry is running. Blocks a second press and says why. */
  readonly retrying?: boolean;
  /** A second way out: a Button that goes somewhere else. */
  readonly escape?: ReactNode;
  /** Overrides the warning glyph. A Lucide icon at 40px or so. */
  readonly icon?: ReactNode;
  readonly testId?: string;
}

export function FailureState({
  title,
  line,
  onRetry,
  retryLabel = 'Try again',
  retrying = false,
  escape,
  icon,
  testId,
}: FailureStateProps): React.JSX.Element {
  const action =
    onRetry === undefined && escape === undefined ? undefined : (
      <>
        {onRetry === undefined ? null : (
          <Button
            size="s"
            feedback="confirm"
            loading={retrying}
            loadingLabel="Trying"
            onClick={onRetry}
            {...(testId === undefined ? {} : { testId: `${testId}-retry` })}
          >
            {retryLabel}
          </Button>
        )}
        {escape}
      </>
    );

  return (
    <EmptyState
      icon={icon ?? <CircleAlert size={40} strokeWidth={2} />}
      title={title}
      line={line}
      {...(action === undefined ? {} : { action })}
      {...(testId === undefined ? {} : { testId })}
    />
  );
}
