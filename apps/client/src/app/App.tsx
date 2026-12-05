import { lazy, Suspense } from 'react';
import { characterIdSchema } from '@roomate/shared';
import { DEFAULT_CHARACTER_ID } from '@roomate/content';
import { Router } from './Router.tsx';
import { ErrorScreen, type ErrorKind } from '../screens/index.ts';
import { SceneLoading } from './SceneLoading.tsx';

/**
 * The app is the shell router.
 *
 * Everything that pulls in three.js is loaded on demand, so the boot screen
 * paints without waiting on the 3D bundle and a broken scene can never stop
 * the shell from rendering. The query flags are development only: they jump
 * straight to a scene without walking the shell.
 */
const ModelViewer = lazy(async () => {
  const module = await import('../dev/ModelViewer.tsx');
  return { default: module.ModelViewer };
});

const RoomPreview = lazy(async () => {
  const module = await import('../dev/RoomPreview.tsx');
  return { default: module.RoomPreview };
});

const FlatGame = lazy(async () => {
  const module = await import('../game/FlatGame.tsx');
  return { default: module.FlatGame };
});

export function App(): React.JSX.Element {
  const isDev = import.meta.env.DEV;
  const query = new URLSearchParams(window.location.search);

  if (isDev && query.has('viewer')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <ModelViewer />
      </Suspense>
    );
  }

  if (isDev && query.has('room')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <RoomPreview query={query} />
      </Suspense>
    );
  }

  if (isDev && query.has('error')) {
    const kinds: readonly ErrorKind[] = ['roomNotFound', 'roomFull', 'offline'];
    const asked = query.get('error');
    const kind = kinds.find((k) => k === asked) ?? 'offline';
    return (
      <ErrorScreen
        kind={kind}
        onRetry={() => {
          window.location.reload();
        }}
      />
    );
  }

  if (isDev && query.has('play')) {
    const picked = characterIdSchema.safeParse(query.get('character'));
    return (
      <Suspense fallback={<SceneLoading />}>
        <FlatGame characterId={picked.success ? picked.data : DEFAULT_CHARACTER_ID} seed="FLAT3B" />
      </Suspense>
    );
  }

  return <Router />;
}
