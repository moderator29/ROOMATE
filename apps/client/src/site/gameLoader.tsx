/**
 * The game's bundle, asked for once.
 *
 * The landing calls `loadGame()` the moment somebody presses Play, so the
 * download runs while the crown curtain is still closing; the entrance's
 * lazy root awaits the same promise and finds it already on its way.
 */

import type { ComponentType } from 'react';

let pending: Promise<{ default: ComponentType }> | null = null;

export function loadGame(): Promise<{ default: ComponentType }> {
  pending ??= (async () => {
    const [{ App }, { AppBoundary }, { primeServerUrl }, { unlockAudioOnFirstTap }] =
      await Promise.all([
        import('../app/App.tsx'),
        import('../app/AppBoundary.tsx'),
        import('../net/config.ts'),
        import('../platform/unlockAudioOnFirstTap.ts'),
      ]);
    /*
     * Resolve where the server is before the game's first render, so a
     * player who goes straight into a flat is not racing the lookup. It
     * never rejects: with no `/server.json` the build-time value stays.
     */
    await primeServerUrl();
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
  })();
  return pending;
}
