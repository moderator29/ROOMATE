/**
 * Pitch film 3, "Take Off", as a page (`/film3.html`, dev server only): the
 * set for the current frame, mounted alone, and the overlays over it.
 *
 * `?at=<frame>` opens the film at a frame. `?step` hands the clock to the
 * render tool (`tools/film3/render.ts`) through `window.roomateFilm`; the
 * tool also takes the page's animation frames and time, so a frame is drawn
 * only when it is stepped. Without `?step` the film plays in real time.
 */

import { lazy, Suspense, useEffect, useMemo, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import {
  TAKE_OFF_FPS,
  TAKE_OFF_SECONDS,
  TAKE_OFF_SETS,
  takeOffSetAt,
  type TakeOffSetId,
} from '@roomate/content';
import { filmFrame, setFilmFrame, useFilmFrame } from './clock.ts';
import { filmBusy } from './loading.ts';
import { Pending } from './FilmStage.tsx';
import { Overlays } from './overlay/Overlays.tsx';

type SetModule = Promise<{ default: ComponentType }>;

const LOADERS: Readonly<Partial<Record<TakeOffSetId, () => SetModule>>> = {
  motto: () => import('./sets/FlatSet.tsx').then((m) => ({ default: m.FlatSet })),
  flat: () => import('./sets/FlatSet.tsx').then((m) => ({ default: m.FlatSet })),
  kerb: () => import('./sets/KerbSet.tsx').then((m) => ({ default: m.KerbSet })),
  drive: () =>
    query().has('ring-road')
      ? import('./sets/RingRoadSet.tsx').then((m) => ({ default: m.RingRoadSet }))
      : query().has('cab-fare')
        ? import('./sets/CabFareSet.tsx').then((m) => ({ default: m.CabFareSet }))
        : import('./sets/DriveSet.tsx').then((m) => ({ default: m.DriveSet })),
  airfield: () => import('./sets/AirfieldSet.tsx').then((m) => ({ default: m.AirfieldSet })),
  terminal: () => import('./sets/TerminalSet.tsx').then((m) => ({ default: m.TerminalSet })),
  boarding: () => import('./sets/BoardingSet.tsx').then((m) => ({ default: m.BoardingSet })),
  cabin: () => import('./sets/CabinSet.tsx').then((m) => ({ default: m.CabinSet })),
  takeoff: () => import('./sets/TakeoffSet.tsx').then((m) => ({ default: m.TakeoffSet })),
  train: () => import('./sets/TrainSet.tsx').then((m) => ({ default: m.TrainSet })),
  coast: () => import('./sets/CoastSet.tsx').then((m) => ({ default: m.CoastSet })),
  homeward: () => import('./sets/CabinSet.tsx').then((m) => ({ default: m.HomewardSet })),
  snow: () => import('./sets/SnowSet.tsx').then((m) => ({ default: m.SnowSet })),
};

const SET_VIEWS: Readonly<Partial<Record<TakeOffSetId, ComponentType>>> = Object.fromEntries(
  Object.entries(LOADERS).map(([id, load]) => [id, lazy(load)]),
);

export interface FilmControl {
  readonly fps: number;
  readonly frames: number;
  readonly sets: typeof TAKE_OFF_SETS;
  frame: () => number;
  /** Moves the film to a frame and commits the page for it. */
  go: (frame: number) => void;
  /** True while the current set is still loading. */
  busy: () => boolean;
}

declare global {
  interface Window {
    roomateFilm?: FilmControl;
  }
}

function query(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

export function FilmPage(): React.JSX.Element {
  const frames = Math.round(TAKE_OFF_SECONDS * TAKE_OFF_FPS);
  const stepped = useMemo(() => query().has('step'), []);
  useMemo(() => {
    const at = Number(query().get('at') ?? '0');
    setFilmFrame(Number.isFinite(at) ? Math.min(frames - 1, Math.max(0, Math.round(at))) : 0);
  }, [frames]);

  useEffect(() => {
    window.roomateFilm = {
      fps: TAKE_OFF_FPS,
      frames,
      sets: TAKE_OFF_SETS,
      frame: filmFrame,
      go: (next) => {
        flushSync(() => setFilmFrame(next));
      },
      busy: filmBusy,
    };
    if (stepped) return () => Reflect.deleteProperty(window, 'roomateFilm');
    const started = performance.now();
    const first = filmFrame();
    let id = requestAnimationFrame(function tick(now) {
      setFilmFrame((first + Math.floor(((now - started) / 1000) * TAKE_OFF_FPS)) % frames);
      id = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(id);
      Reflect.deleteProperty(window, 'roomateFilm');
    };
  }, [frames, stepped]);

  const frame = useFilmFrame();
  const set = takeOffSetAt(frame / TAKE_OFF_FPS);
  const View = SET_VIEWS[set.id];
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0f1012' }}>
      {View === undefined ? null : (
        <Suspense fallback={<Pending />}>
          <View key={set.id} />
        </Suspense>
      )}
      <Overlays />
    </div>
  );
}
