/**
 * The game's bundle, asked for once.
 *
 * The landing calls `loadGame()` the moment somebody presses Play, so the
 * download runs while the crown curtain is still closing; the entrance's
 * lazy root awaits the same promise and finds it already on its way.
 *
 * The flat is asked for beside the shell, not after it: the shell used to
 * arrive, start, and only then ask for the 3D world, which on a phone is a
 * second full wait. A load that fails is forgotten, so pressing Play again
 * tries again.
 */

import type { ComponentType } from 'react';
import { loadChunk } from '../platform/loadChunk.ts';

let pending: Promise<{ default: ComponentType }> | null = null;

export function loadGame(route = window.location.hash.slice(1)): Promise<{
  default: ComponentType;
}> {
  if (route === 'play') warmFlat();
  pending ??= fetchGame().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

/** Starts the flat's own code and its bodies on their way. A failure is the flat's to report. */
function warmFlat(): void {
  import('../app/askAhead.ts').then(({ askForBodies }) => askForBodies()).catch(() => undefined);
  import('../screens/FlatScreen.tsx').catch(() => undefined);
}

/** Longest the game waits to be told where its server is, in milliseconds. */
const SERVER_WAIT_MS = 2_500;

/**
 * Resolves where the server is before the game's first render, so a player
 * who goes straight into a flat is not racing the lookup. It runs beside
 * the code's download and never holds the game up: with no `/server.json`,
 * or one that hangs, the build-time value stays.
 */
async function serverFound(): Promise<void> {
  const { primeServerUrl } = await import('../net/config.ts');
  await Promise.race([
    primeServerUrl(),
    new Promise<void>((resolve) => setTimeout(resolve, SERVER_WAIT_MS)),
  ]);
}

async function fetchGame(): Promise<{ default: ComponentType }> {
  const [{ App }, { AppBoundary }, { unlockAudioOnFirstTap }] = await loadChunk(() =>
    Promise.all([
      import('../app/App.tsx'),
      import('../app/AppBoundary.tsx'),
      import('../platform/unlockAudioOnFirstTap.ts'),
      serverFound(),
    ]),
  );
  /*
   * An iPhone drops every sound until an audio context is started inside
   * a real gesture. This arms the first one, whichever button it lands on.
   */
  unlockAudioOnFirstTap();
  function GameRoot(): React.JSX.Element {
    return (
      <AppBoundary>
        <App />
      </AppBoundary>
    );
  }
  return { default: GameRoot };
}
