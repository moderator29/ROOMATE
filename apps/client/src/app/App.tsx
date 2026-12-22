import { lazy, Suspense } from 'react';
import { Router } from './Router.tsx';
import { AccountGate } from '../auth/AccountGate.tsx';
import { SceneLoading } from './SceneLoading.tsx';
import { loadChunk } from '../platform/loadChunk.ts';
import { useGameViewport } from '../platform/useGameViewport.ts';

/**
 * The app is the shell router.
 *
 * Everything that pulls in three.js is loaded on demand, so the boot screen
 * paints without waiting on the 3D bundle and a broken scene can never stop
 * the shell from rendering.
 *
 * `?viewer` is the one query flag that ships: the character test is a screen
 * players can reach from their profile, and the flag is the link the founder
 * sends someone to look at the raccoons without walking the shell. The rest
 * are development only and live in `dev/DevRoutes.tsx`, which a production
 * build does not contain.
 */
const CharacterTestScreen = lazy(async () => {
  const module = await loadChunk(() => import('../screens/menus.ts'));
  return { default: module.CharacterTestScreen };
});

const DevRoutes = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import('../dev/DevRoutes.tsx');
      return { default: module.DevRoutes };
    })
  : null;

export function App(): React.JSX.Element {
  useGameViewport();
  const query = new URLSearchParams(window.location.search);

  if (query.has('viewer')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <CharacterTestScreen />
      </Suspense>
    );
  }

  /* Login first (founder, 16 December): every player has an account before playing. */
  const game = (
    <AccountGate>
      <Router />
    </AccountGate>
  );

  if (DevRoutes === null) return game;
  return (
    <Suspense fallback={<SceneLoading />}>
      <DevRoutes query={query}>{game}</DevRoutes>
    </Suspense>
  );
}
