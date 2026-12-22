import { lazy, Suspense } from 'react';
import { Router } from './Router.tsx';
import { AccountGate } from '../auth/AccountGate.tsx';
import { SceneLoading } from './SceneLoading.tsx';
import { loadChunk } from '../platform/loadChunk.ts';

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

<<<<<<< HEAD
const StyleFrame = lazy(async () => {
  const module = await import('../dev/styleFrame/StyleFrame.tsx');
  return { default: module.StyleFrame };
});

const RecsPreview = lazy(async () => {
  const module = await import('../dev/RecsPreview.tsx');
  return { default: module.RecsPreview };
});

const WearGrid = lazy(async () => {
  const module = await import('../dev/WearGrid.tsx');
  return { default: module.WearGrid };
});

const FaceSheet = lazy(async () => {
  const module = await import('../dev/FaceSheet.tsx');
  return { default: module.FaceSheet };
});

const Lookbook = lazy(async () => {
  const module = await import('../dev/Lookbook.tsx');
  return { default: module.Lookbook };
});

const ClipSheet = lazy(async () => {
  const module = await import('../dev/ClipSheet.tsx');
  return { default: module.ClipSheet };
});
const SeatSheet = lazy(async () => {
  const module = await import('../dev/SeatSheet.tsx');
  return { default: module.SeatSheet };
});

const DoorSheet = lazy(async () => {
  const module = await import('../dev/DoorSheet.tsx');
  return { default: module.DoorSheet };
});

const Showcase = lazy(async () => {
  const module = await import('../dev/Showcase.tsx');
  return { default: module.Showcase };
});

const FilmPage = lazy(async () => {
  const { FilmPage: page } = await import('../dev/film/FilmPage.tsx');
  return { default: page };
});
const FlatGame = lazy(async () => {
  const module = await import('../game/FlatGame.tsx');
  return { default: module.FlatGame };
});
=======
const DevRoutes = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import('../dev/DevRoutes.tsx');
      return { default: module.DevRoutes };
    })
  : null;
>>>>>>> c46ab728ad4171fea80987fe06cf1325f78b40c9

export function App(): React.JSX.Element {
  const query = new URLSearchParams(window.location.search);

  if (query.has('viewer')) {
    return (
      <Suspense fallback={<SceneLoading />}>
<<<<<<< HEAD
        <WearGrid
          itemId={query.get('weargrid') ?? ''}
          from={query.get('from') ?? 'front'}
          only={query.get('only') ?? ''}
        />
      </Suspense>
    );
  }

  if (isDev && query.has('faces')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <FaceSheet query={query} />
      </Suspense>
    );
  }

  if (isDev && query.has('lookbook')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <Lookbook query={query} />
      </Suspense>
    );
  }

  if (isDev && query.has('showcase')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <Showcase query={query} />
      </Suspense>
    );
  }

  if (isDev && query.has('seats')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <SeatSheet query={query} />
      </Suspense>
    );
  }

  if (isDev && query.has('doorwalk')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <DoorSheet query={query} />
      </Suspense>
    );
  }

  if (isDev && query.has('clips')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <ClipSheet query={query} />
      </Suspense>
    );
  }

  if (isDev && query.has('recs')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <RecsPreview query={query} />
      </Suspense>
    );
  }

  if (isDev && (query.get('frame') === 'apartment' || query.get('frame') === 'flat')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <StyleFrame />
      </Suspense>
    );
  }

  if (isDev && query.get('film') === '1') {
    return (
      <Suspense fallback={<SceneLoading />}>
        <FilmPage reelId={query.get('reel') ?? 'open'} />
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

  /* The spin against a stand-in server, for the screenshot pass. */
  if (isDev && query.has('spinwith')) {
    return <SpinScreen service={devSpin()} />;
  }

  if (isDev && query.has('recap')) {
    return <DevRecap mode={query.get('recap') ?? undefined} />;
  }

  /* A render that throws, to prove the app-wide net catches it (e2e only). */
  if (isDev && query.has('crash')) {
    return <Crash />;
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
=======
        <CharacterTestScreen />
>>>>>>> c46ab728ad4171fea80987fe06cf1325f78b40c9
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
