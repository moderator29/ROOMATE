/**
 * What the player sees while the connection is doing something.
 *
 * Connecting and reconnecting slide a small banner down from the top: the
 * game carries on underneath. A real failure takes the screen, says what
 * happened in plain words and offers one button.
 *
 * Agent A1 owns the shared `ErrorScreen`. It did not exist when this was
 * written, so `ErrorPanel` below takes the same props (title, message,
 * onRetry) and can be swapped for it in one line.
 */

import { useEffect, useState } from 'react';
import { Loader2, PlugZap, RotateCw } from 'lucide-react';
import { useNetStore } from './store.ts';
import { requestRetry } from './NetProvider.tsx';
import './net.css';

export interface ErrorPanelProps {
  readonly title: string;
  readonly message: string;
  readonly retryLabel?: string;
  readonly onRetry?: () => void;
}

export function ErrorPanel({
  title,
  message,
  retryLabel = 'Try again',
  onRetry,
}: ErrorPanelProps): React.JSX.Element {
  return (
    <div className="net-error" role="alertdialog" aria-labelledby="net-error-title">
      <div className="net-error__panel">
        <h2 className="net-error__title" id="net-error-title">
          {title}
        </h2>
        <p className="net-error__message">{message}</p>
        {onRetry ? (
          <button type="button" className="net-button" onClick={onRetry}>
            <RotateCw size={18} aria-hidden />
            {retryLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** A banner that slides in, waits for the state it describes, and slides out. */
function Banner({ label }: { readonly label: string }): React.JSX.Element {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div
      className={`net-banner${shown ? ' net-banner--in' : ''}`}
      role="status"
      data-testid="net-banner"
    >
      <span className="net-banner__dot" aria-hidden />
      {label}
    </div>
  );
}

export function ConnectionOverlay(): React.JSX.Element | null {
  const status = useNetStore((s) => s.status);
  const failure = useNetStore((s) => s.failure);

  if (status === 'connecting') return <Banner label="Finding the flat" />;
  if (status === 'reconnecting') return <Banner label="Reconnecting" />;

  if (status === 'failed' && failure) {
    return (
      <ErrorPanel
        title={failure.title}
        message={failure.message}
        retryLabel={failure.canRetry ? 'Try again' : 'Start a new flat'}
        onRetry={() => {
          if (failure.canRetry) {
            requestRetry();
            return;
          }
          // No code to go back to: open a fresh flat.
          const url = new URL(window.location.href);
          url.searchParams.delete('flat');
          window.location.href = url.toString();
        }}
      />
    );
  }

  return null;
}

/** A small spinner for callers that need one inline. */
export function Spinner(): React.JSX.Element {
  return <Loader2 size={18} aria-hidden className="net-spinner" />;
}

/** The icon the lobby uses for a dead server. */
export const OfflineIcon = PlugZap;
