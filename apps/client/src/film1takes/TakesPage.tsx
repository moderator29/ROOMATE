/**
 * Film 1's slot takes as a page (`/film1takes.html?take=<id>`, dev server
 * only): one take, from its first frame, on the film's frame clock. `?step`
 * hands the clock to the render tool (`tools/film1/render.ts --page
 * film1takes.html?take=<id>`) through `window.roomateFilm`, the same handle
 * the main cut's page gives it; without `?step` the take plays in real time.
 */

import { useEffect, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { MEET_FPS, MEET_SLOT_TAKES } from '@roomate/content';
import { filmFrame, setFilmFrame } from '../film1/clock.ts';
import { filmBusy } from '../film1/loading.ts';
import { FlatTake, isIndoorTake } from './FlatTake.tsx';
import { StreetTake } from './StreetTake.tsx';
import { TakeOverlay } from './TakeOverlay.tsx';
import { registerDirectorCamera } from '../scene/nearFade.ts';

function query(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

export function TakesPage(): React.JSX.Element {
  const take = MEET_SLOT_TAKES[query().get('take') ?? 'chores'];
  const seconds = take?.scene.seconds ?? 1;
  const frames = Math.round(seconds * MEET_FPS);
  const stepped = useMemo(() => query().has('step'), []);
  useMemo(() => {
    const at = Number(query().get('at') ?? '0');
    setFilmFrame(Number.isFinite(at) ? Math.min(frames - 1, Math.max(0, Math.round(at))) : 0);
  }, [frames]);

  /* A film's camera is placed on purpose: every body drawn solid, none faded. */
  useEffect(() => registerDirectorCamera(), []);

  useEffect(() => {
    const control = {
      fps: MEET_FPS,
      frames,
      sets: [{ id: take?.id ?? 'none', from: 0, to: seconds }],
      frame: filmFrame,
      go: (next: number) => {
        flushSync(() => setFilmFrame(next));
      },
      busy: filmBusy,
    };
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
  }, [frames, seconds, stepped, take]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0f1012' }}>
      {take === undefined ? null : isIndoorTake(take) ? (
        <FlatTake take={take} />
      ) : (
        <StreetTake take={take} />
      )}
      {take === undefined || query().has('bare') ? null : <TakeOverlay take={take} />}
    </div>
  );
}
