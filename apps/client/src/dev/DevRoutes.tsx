/**
 * The development-only pages behind a query flag: `room`, `faces`, `error`,
 * `play`, `recap` and the rest.
 *
 * They live here, in one chunk `app/App.tsx` asks for only in a dev build.
 * Written beside the app, their lazy imports survived into production: a
 * player never fetched one, but twelve of them were built, and every shared
 * chunk was cut round them.
 */

import { lazy, Suspense } from 'react';
import { characterIdSchema } from '@roomate/shared';
import { DEFAULT_CHARACTER_ID } from '@roomate/content';
import { DevRecap } from '../app/DevRecap.tsx';
import { SceneLoading } from '../app/SceneLoading.tsx';
import { ErrorScreen, type ErrorKind } from '../screens/ErrorScreen.tsx';
import { SpinScreen, devSpin } from '../screens/spin/index.ts';

const RoomPreview = lazy(async () => {
  const module = await import('./RoomPreview.tsx');
  return { default: module.RoomPreview };
});

const StyleFrame = lazy(async () => {
  const module = await import('./styleFrame/StyleFrame.tsx');
  return { default: module.StyleFrame };
});

const RecsPreview = lazy(async () => {
  const module = await import('./RecsPreview.tsx');
  return { default: module.RecsPreview };
});

const WearGrid = lazy(async () => {
  const module = await import('./WearGrid.tsx');
  return { default: module.WearGrid };
});

const GarmentSheet = lazy(async () => {
  const module = await import('./GarmentSheet.tsx');
  return { default: module.GarmentSheet };
});

const FaceSheet = lazy(async () => {
  const module = await import('./FaceSheet.tsx');
  return { default: module.FaceSheet };
});

const Lookbook = lazy(async () => {
  const module = await import('./Lookbook.tsx');
  return { default: module.Lookbook };
});

const ClipSheet = lazy(async () => {
  const module = await import('./ClipSheet.tsx');
  return { default: module.ClipSheet };
});

const SeatSheet = lazy(async () => {
  const module = await import('./SeatSheet.tsx');
  return { default: module.SeatSheet };
});

const DoorSheet = lazy(async () => {
  const module = await import('./DoorSheet.tsx');
  return { default: module.DoorSheet };
});

const MotionStage = lazy(async () => {
  const module = await import('./MotionStage.tsx');
  return { default: module.MotionStage };
});

const PassingSheet = lazy(async () => {
  const module = await import('./PassingSheet.tsx');
  return { default: module.PassingSheet };
});

const CastSheet = lazy(async () => {
  const module = await import('./CastSheet.tsx');
  return { default: module.CastSheet };
});

const WalkStrip = lazy(async () => {
  const module = await import('./WalkStrip.tsx');
  return { default: module.WalkStrip };
});

const CutSheet = lazy(async () => {
  const module = await import('./CutSheet.tsx');
  return { default: module.CutSheet };
});

const Showcase = lazy(async () => {
  const module = await import('./Showcase.tsx');
  return { default: module.Showcase };
});

const FilmPage = lazy(async () => {
  const { FilmPage: page } = await import('./film/FilmPage.tsx');
  return { default: page };
});
const FlatGame = lazy(async () => {
  const module = await import('../game/FlatGame.tsx');
  return { default: module.FlatGame };
});

/** The page the address asks for, or the game itself when no flag here is set. */
export function DevRoutes({
  query,
  children,
}: {
  readonly query: URLSearchParams;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  if (query.has('weargrid')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <WearGrid
          itemId={query.get('weargrid') ?? ''}
          from={query.get('from') ?? 'front'}
          only={query.get('only') ?? ''}
        />
      </Suspense>
    );
  }

  if (query.has('garments')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <GarmentSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('faces')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <FaceSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('lookbook')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <Lookbook query={query} />
      </Suspense>
    );
  }

  if (query.has('showcase')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <Showcase query={query} />
      </Suspense>
    );
  }

  if (query.has('motion')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <MotionStage query={query} />
      </Suspense>
    );
  }

  if (query.has('seats')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <SeatSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('doorwalk')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <DoorSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('passing')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <PassingSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('cast')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <CastSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('walkstrip')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <WalkStrip query={query} />
      </Suspense>
    );
  }

  if (query.has('clips')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <ClipSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('cuts')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <CutSheet query={query} />
      </Suspense>
    );
  }

  if (query.has('recs')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <RecsPreview query={query} />
      </Suspense>
    );
  }

  if (query.get('frame') === 'apartment' || query.get('frame') === 'flat') {
    return (
      <Suspense fallback={<SceneLoading />}>
        <StyleFrame />
      </Suspense>
    );
  }

  if (query.get('film') === '1') {
    return (
      <Suspense fallback={<SceneLoading />}>
        <FilmPage reelId={query.get('reel') ?? 'open'} />
      </Suspense>
    );
  }

  if (query.has('room')) {
    return (
      <Suspense fallback={<SceneLoading />}>
        <RoomPreview query={query} />
      </Suspense>
    );
  }

  /* The spin against a stand-in server, for the screenshot pass. */
  if (query.has('spinwith')) {
    return <SpinScreen service={devSpin()} />;
  }

  if (query.has('recap')) {
    return <DevRecap mode={query.get('recap') ?? undefined} />;
  }

  /* A render that throws, to prove the app-wide net catches it (e2e only). */
  if (query.has('crash')) {
    return <Crash />;
  }

  if (query.has('error')) {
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

  if (query.has('play')) {
    const picked = characterIdSchema.safeParse(query.get('character'));
    return (
      <Suspense fallback={<SceneLoading />}>
        <FlatGame characterId={picked.success ? picked.data : DEFAULT_CHARACTER_ID} seed="FLAT3B" />
      </Suspense>
    );
  }

  return <>{children}</>;
}

/** Throws on render: the dev-only stand-in for a screen that breaks. */
function Crash(): React.JSX.Element {
  throw new Error('A screen broke on purpose (?crash).');
}
