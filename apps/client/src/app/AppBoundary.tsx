/**
 * The last net under the whole game.
 *
 * Without it, anything that throws during a render leaves a blank page: no
 * words, no way out. With it, the player gets the game's own failure screen
 * with Reload, and Back to the title. A broken model never reaches this —
 * `scene/ModelBoundary.tsx` catches those in place — so this is only for a
 * crash that took a whole screen down.
 */

import type { ReactNode } from 'react';
import { ErrorBoundary } from '../ui/index.ts';
import { ChunkLoadError } from '../platform/loadChunk.ts';
import { ErrorScreen } from '../screens/ErrorScreen.tsx';

function reload(): void {
  window.location.reload();
}

function toTitle(): void {
  window.location.assign(window.location.pathname);
}

export function AppBoundary({ children }: { readonly children: ReactNode }): React.JSX.Element {
  return (
    <ErrorBoundary
      fallback={(error) => (
        /* Code that never arrived is a connection, not a crash, and is said as one. */
        <ErrorScreen
          kind={error instanceof ChunkLoadError ? 'offline' : 'crash'}
          onRetry={reload}
          onBack={toTitle}
        />
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
