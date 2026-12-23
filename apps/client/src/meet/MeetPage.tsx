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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useFrame } from '@react-three/fiber';
import { Object3D, type SpotLight } from 'three';
import {
  BREAKFAST_LIGHT,
  DEAD_OF_NIGHT_HOME,
  MEET_FPS,
  MEET_SHOTS,
  MORNING_HOME,
  SUPPER_LIGHT,
  THIEF_LIGHT,
  VISIT_LIGHT,
  sceneSecond,
  type HomeLightLook,
  type MeetLight,
  type MeetShot,
  type ChairLight,
  type WallPanel,
} from '@roomate/content';
import { sceneClock, DirectedStage, type StageActing } from '../comedy/directed/DirectedStage.tsx';
import { ChairProp } from '../film4/ChairProp.tsx';
import { HouseScene } from '../scene/HouseScene.tsx';
import { registerDirectorCamera } from '../scene/nearFade.ts';
import { ContainerContents } from '../scene/things/ContainerContents.tsx';
import { filmSeconds, setFilmFrame, smooth } from '../film1/clock.ts';
import { filmBusy, waitFor } from '../film1/loading.ts';
import { useFilmLips } from '../film1/lips.ts';
import { meetEyes, meetMark } from './eyes.ts';
import { actTake } from '../film1takes/takeLips.ts';

/** Frames a second of the film. The shared film clock counts its own (`MEET_FPS`). */
const FPS = 24;

const LIGHT: Readonly<Record<MeetLight, HomeLightLook>> = {
  breakfast: BREAKFAST_LIGHT,
  morning: MORNING_HOME,
  day: VISIT_LIGHT,
  evening: SUPPER_LIGHT,
  night: DEAD_OF_NIGHT_HOME,
  thief: THIEF_LIGHT,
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

/** How high the light hangs, metres. */
const SPOT_HEIGHT_M = 2.4;

/** A light that finds something in the middle of a shot (`MeetShot.spot`). */
function SpotOn({ spot }: { readonly spot: ChairLight }): React.JSX.Element {
  const light = useRef<SpotLight>(null);
  const aim = useMemo(() => new Object3D(), []);
  const [x, z] = spot.at;
  useFrame(() => {
    if (light.current !== null)
      light.current.intensity = spot.intensity * smooth(filmSeconds(), spot.from, spot.to);
  });
  return (
    <>
      <primitive object={aim} position={[x, 0.3, z]} />
      <spotLight
        ref={light}
        target={aim}
        position={[x - 0.5, SPOT_HEIGHT_M, z + 0.7]}
        color="#ffe0b0"
        intensity={0}
        angle={0.34}
        penumbra={0.8}
        distance={5}
      />
    </>
  );
}

/** The top of a full wall (`scene/Apartment.tsx`), metres. */
const WALL_TOP_M = 2.6;

/** Plain plaster over the whole landing; it stops no lamp, for the lamps hang under it. */
function Ceiling({ interior }: { readonly interior: MeetShot['interior'] }): React.JSX.Element {
  return (
    <mesh position={[interior.width / 2, WALL_TOP_M, interior.depth / 2]} rotation-x={Math.PI / 2}>
      <planeGeometry args={[interior.width, interior.depth]} />
      <meshStandardMaterial color="#ded7c8" roughness={0.95} />
    </mesh>
  );
}

/** Thicker than the stub the house leaves standing, metres. */
const PANEL_M = 0.16;

/** A plain wall where the house has opened one up for the lens. */
function Panel({ panel }: { readonly panel: WallPanel }): React.JSX.Element {
  const [[x1, z1], [x2, z2]] = panel;
  return (
    <mesh
      position={[(x1 + x2) / 2, WALL_TOP_M / 2, (z1 + z2) / 2]}
      rotation-y={-Math.atan2(z2 - z1, x2 - x1)}
      receiveShadow
    >
      <boxGeometry args={[Math.hypot(x2 - x1, z2 - z1), WALL_TOP_M, PANEL_M]} />
      <meshStandardMaterial color="#e4ddce" roughness={0.95} />
    </mesh>
  );
}

function Shot({ shot }: { readonly shot: MeetShot }): React.JSX.Element {
  const { scene, interior } = shot;
  const lips = useFilmLips();
  const acting = useMemo<StageActing>(() => {
    const talk = actTake(lips, shot.voices);
    return (id, motion) => {
      talk(id, motion);
      if (shot.closerFrom !== undefined && filmSeconds() >= shot.closerFrom)
        meetMark(scene, id, filmSeconds(), motion);
      meetEyes(scene, id, filmSeconds(), motion);
      if (shot.pricks?.who === id)
        motion.prick = shot.pricks.at.filter((t) => t <= filmSeconds()).length;
    };
  }, [lips, shot.voices, shot.closerFrom, shot.pricks, scene]);
  /* Not set back here: a stage whose models are all in is ready before this runs. */
  useEffect(() => waitFor(() => !sceneClock.ready), []);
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
      <DirectedStage scene={scene} room={room} driven bubbles={false} acting={acting} />
      {shot.panels?.map((panel) => (
        <Panel key={panel.join()} panel={panel} />
      ))}
      {shot.ceiling === true ? <Ceiling interior={interior} /> : null}
      {shot.spot === undefined ? null : <SpotOn spot={shot.spot} />}
      {shot.redChair === undefined ? null : <ChairProp chair={shot.redChair} />}
      <ContainerContents objects={set.objects} chillerStock={scene.fridge} />
    </HouseScene>
  );
}

export function MeetPage(): React.JSX.Element {
  const [placed, setPlaced] = useState(() => placedAt(0));
  const go = useCallback((frame: number) => {
    const next = placedAt(frame);
    if (next === undefined) return;
    setFilmFrame(sceneSecond(next.shot, (frame - next.from) / FPS) * MEET_FPS);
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
      {placed === undefined ? null : <Shot key={placed.shot.id} shot={placed.shot} />}
    </div>
  );
}
