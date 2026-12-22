/**
 * The film Meet the Roommates as a page: `/meet.html?take=<id>[,<id>]`, or
 * the whole cut without `take`. Its shots are data (`MEET_SHOTS`), each on
 * the game's own rooms, light, bodies and faces. The picture only: captions,
 * name cards, titles and sound are laid on at the join.
 *
 * `?step` hands the clock to the render tool through `window.roomateFilm`.
 * Frames 0 to `lead` of every shot are the run-up, for poses to settle; the
 * tool cuts them off.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { useFrame } from '@react-three/fiber';
import {
  DEAD_OF_NIGHT_HOME,
  MEET_FPS,
  MEET_SHOTS,
  MORNING_HOME,
  SUPPER_LIGHT,
  VISIT_LIGHT,
  type HomeLightLook,
  type MeetLight,
  type MeetShot,
} from '@roomate/content';
import { sceneClock, DirectedStage, type StageActing } from '../comedy/directed/DirectedStage.tsx';
import { HouseScene } from '../scene/HouseScene.tsx';
import { registerDirectorCamera } from '../scene/nearFade.ts';
import { ContainerContents } from '../scene/things/ContainerContents.tsx';
import { filmSeconds, setFilmFrame } from '../film1/clock.ts';
import { filmBusy, waitFor } from '../film1/loading.ts';
import { useFilmLips } from '../film1/lips.ts';
import { meetEyes } from './eyes.ts';
import { actTake } from '../film1takes/takeLips.ts';

/** Frames a second of the film. The shared film clock counts its own (`MEET_FPS`). */
const FPS = 24;

const LIGHT: Readonly<Record<MeetLight, HomeLightLook>> = {
  morning: MORNING_HOME,
  day: VISIT_LIGHT,
  evening: SUPPER_LIGHT,
  night: DEAD_OF_NIGHT_HOME,
};

interface Placed {
  readonly shot: MeetShot;
  readonly from: number;
  readonly to: number;
}

/** The shots asked for, end to end, in frames. */
function laidOut(asked: string | null): readonly Placed[] {
  const ids = asked?.split(',');
  const shots =
    ids === undefined ? MEET_SHOTS : ids.flatMap((id) => MEET_SHOTS.filter((s) => s.id === id));
  let at = 0;
  return shots.map((shot) => {
    const from = at;
    at += Math.round(shot.scene.seconds * FPS);
    return { shot, from, to: at };
  });
}

const QUERY = new URLSearchParams(window.location.search);
const PLACED = laidOut(QUERY.get('take'));
const FRAMES = PLACED.at(-1)?.to ?? 0;

const placedAt = (frame: number): Placed | undefined =>
  PLACED.find(({ to }) => frame < to) ?? PLACED.at(-1);

function Driver(): null {
  useFrame(() => {
    sceneClock.time = filmSeconds();
  }, -10);
  return null;
}

function Shot({ shot }: { readonly shot: MeetShot }): React.JSX.Element {
  const { scene, interior } = shot;
  const lips = useFilmLips();
  const acting = useMemo<StageActing>(() => {
    const talk = actTake(lips, shot.voices);
    return (id, motion) => {
      talk(id, motion);
      meetEyes(scene, id, filmSeconds(), motion);
    };
  }, [lips, shot.voices, scene]);
  useEffect(() => waitFor(() => !sceneClock.ready), [shot.id]);
  const set = useMemo(
    () => ({
      ...interior,
      objects: interior.objects.filter(({ id }) => !scene.struck.includes(id)),
    }),
    [interior, scene.struck],
  );
  const room = useMemo(
    () => ({ ...set, objects: [...set.objects, ...scene.dressing] }),
    [set, scene.dressing],
  );
  return (
    <HouseScene
      director
      hours={scene.hour}
      interior={set}
      extras={scene.dressing}
      homeLight={LIGHT[shot.light]}
      outside="street"
    >
      <Driver />
      <DirectedStage
        key={shot.id}
        scene={scene}
        room={room}
        driven
        bubbles={false}
        acting={acting}
      />
      <ContainerContents objects={set.objects} chillerStock={scene.fridge} />
    </HouseScene>
  );
}

/** Shots in one home, in one light, share it: only the cast changes between them. */
const homeOf = ({ interior, light }: MeetShot): string => `${interior.id} ${light}`;

export function MeetPage(): React.JSX.Element {
  const [placed, setPlaced] = useState(() => placedAt(0));
  const go = useCallback((frame: number) => {
    const next = placedAt(frame);
    if (next === undefined) return;
    setFilmFrame((frame - next.from) * (MEET_FPS / FPS));
    setPlaced(next);
  }, []);

  /* A film's camera is placed on purpose: every body drawn solid, none faded. */
  useEffect(() => registerDirectorCamera(), []);
  useEffect(() => {
    let at = 0;
    const control = {
      fps: FPS,
      frames: FRAMES,
      sets: PLACED.map(({ shot, from, to }) => ({
        id: shot.id,
        from: from / FPS,
        to: to / FPS,
        lead: shot.lead,
      })),
      frame: () => at,
      go: (frame: number) => {
        at = frame;
        flushSync(() => {
          go(frame);
        });
      },
      busy: filmBusy,
    };
    Reflect.set(window, 'roomateFilm', control);
    let id = 0;
    if (!QUERY.has('step')) {
      const started = performance.now();
      id = requestAnimationFrame(function tick(now) {
        go(Math.floor(((now - started) / 1000) * FPS) % Math.max(1, FRAMES));
        id = requestAnimationFrame(tick);
      });
    }
    return () => {
      cancelAnimationFrame(id);
      Reflect.deleteProperty(window, 'roomateFilm');
    };
  }, [go]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0f1012' }}>
      {placed === undefined ? null : <Shot key={homeOf(placed.shot)} shot={placed.shot} />}
    </div>
  );
}
