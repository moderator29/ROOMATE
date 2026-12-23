/**
 * Pitch film 1, "Meet the Roommates", as a page (`/film1.html`, dev server
 * only): the set for the current frame, mounted alone, and the overlays.
 *
 * `?at=<frame>` opens the film at a frame. `?step` hands the clock to the
 * render tool (`tools/film1/render.ts`) through `window.roomateFilm`.
 * Without `?step` the film plays in real time.
 */

import { lazy, Suspense, useEffect, useMemo, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import {
  MEET_FPS,
  MEET_SECONDS,
  MEET_SETS,
  isTakeSlot,
  meetSetAt,
  type MeetSetId,
} from '@roomate/content';
import { filmFrame, setFilmFrame, useFilmFrame } from './clock.ts';
import { pendingStarted } from '../film3/loading.ts';
import { filmBusy } from './loading.ts';
import { Overlays } from './overlay/Overlays.tsx';
import { SlotCard } from './sets/SlotCard.tsx';
import { registerDirectorCamera } from '../scene/nearFade.ts';

type SetModule = Promise<{ default: ComponentType }>;

const flat = (id: MeetSetId) => (): SetModule =>
  import('./sets/FlatSet.tsx').then((m) => ({
    default: function Flat(): React.JSX.Element | null {
      return <m.FlatSet id={id} />;
    },
  }));

const LOADERS: Readonly<Partial<Record<MeetSetId, () => SetModule>>> = {
  hook: flat('hook'),
  lineup: () => import('./sets/LineupSet.tsx').then((m) => ({ default: m.LineupSet })),
  select: () => import('./sets/SelectSet.tsx').then((m) => ({ default: m.SelectSet })),
  aerial: () => import('./sets/AerialSet.tsx').then((m) => ({ default: m.AerialSet })),
  morning: flat('morning'),
  night: flat('night'),
  ride: () => import('./sets/RideSet.tsx').then((m) => ({ default: m.RideSet })),
  cab: () => import('./sets/CabSet.tsx').then((m) => ({ default: m.CabSet })),
  lift: () => import('./sets/LiftSet.tsx').then((m) => ({ default: m.LiftSet })),
  mall: () => import('./sets/MallSet.tsx').then((m) => ({ default: m.MallSet })),
  evening: flat('evening'),
  endcard: () => import('./sets/EndCardSet.tsx').then((m) => ({ default: m.EndCardSet })),
};

const SET_VIEWS: Readonly<Partial<Record<MeetSetId, ComponentType>>> = Object.fromEntries(
  Object.entries(LOADERS).map(([id, load]) => [id, lazy(load)]),
);

interface FilmControl {
  readonly fps: number;
  readonly frames: number;
  readonly sets: typeof MEET_SETS;
  frame: () => number;
  go: (frame: number) => void;
  busy: () => boolean;
}

function query(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

/** Shown while a set's code loads: counted as loading by the render tool. */
function Pending(): null {
  useEffect(() => pendingStarted(), []);
  return null;
}

/* The opening frame (`?at=`) is set once, before anything renders, so no render ever moves the clock. */
{
  const at = Number(query().get('at') ?? '0');
  const last = Math.round(MEET_SECONDS * MEET_FPS) - 1;
  setFilmFrame(Number.isFinite(at) ? Math.min(last, Math.max(0, Math.round(at))) : 0);
}

export function FilmPage(): React.JSX.Element {
  const frames = Math.round(MEET_SECONDS * MEET_FPS);
  const stepped = useMemo(() => query().has('step'), []);

  /* A film's camera is placed on purpose: every body drawn solid, none faded. */
  useEffect(() => registerDirectorCamera(), []);

  useEffect(() => {
    const control: FilmControl = {
      fps: MEET_FPS,
      frames,
      sets: MEET_SETS,
      frame: filmFrame,
      go: (next) => {
        flushSync(() => setFilmFrame(next));
      },
      busy: filmBusy,
    };
    /* The render tool's handle; typed by film 3's page, read the same way here. */
    Reflect.set(window, 'roomateFilm', control);
    if (stepped) return () => Reflect.deleteProperty(window, 'roomateFilm');
    const started = performance.now();
    const first = filmFrame();
    let id = requestAnimationFrame(function tick(now) {
      setFilmFrame((first + Math.floor(((now - started) / 1000) * MEET_FPS)) % frames);
      id = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(id);
      Reflect.deleteProperty(window, 'roomateFilm');
    };
  }, [frames, stepped]);

  const frame = useFilmFrame();
  const set = meetSetAt(frame / MEET_FPS);
  const View = SET_VIEWS[set.id];
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: query().has('alpha') ? 'transparent' : '#0f1012',
      }}
    >
      {isTakeSlot(set.id) && !query().has('alpha') ? <SlotCard id={set.id} /> : null}
      {View === undefined ? null : (
        <Suspense fallback={<Pending />}>
          <View key={`${set.id}-${String(set.from)}`} />
        </Suspense>
      )}
      {/* `bare`: the picture alone; the words are laid on at the join. */}
      {query().has('bare') ? null : <Overlays />}
    </div>
  );
}
