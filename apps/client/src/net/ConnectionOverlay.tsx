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
import { RotateCw } from '../ui/icons/index.ts';
import { t } from '@roomate/content';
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
  retryLabel = t('net.action.retry'),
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

  if (status === 'connecting') return <Banner label={t('net.status.connecting')} />;
  if (status === 'reconnecting') return <Banner label={t('net.status.reconnecting')} />;

  if (status === 'failed' && failure) {
    return (
      <ErrorPanel
        title={failure.title}
        message={failure.message}
        retryLabel={failure.canRetry ? t('net.action.retry') : t('net.action.fresh')}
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
