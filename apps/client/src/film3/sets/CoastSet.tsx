/**
 * 137.2 to 175.2 s: Gull Point, the game's coast district (`coastTown`),
 * with its townsfolk, beach staff, the Salty Gull and the tram on its
 * timetable. From snow to sunlight: the aerial in, the towel border war,
 * photo four hundred and twelve (as play), the kiosk, the Boss at the
 * halt as the tram pulls out, and the payoff: the Freeloader, who sunbathed
 * through all of it, is a tomato. The tram's windows are glass the game
 * draws opaque, so the Boss has his moment on the platform as it leaves.
 *
 * The district's clock runs on the film's frames (each a thirtieth of a
 * second), so the tram leaves the halt at the same moment every render.
 * Gulls wheel over the sand in the game but never land, so no gull steals
 * a chip here.
 */

import { useMemo } from 'react';
import { COAST_LAYOUT as L, RAIL_REAL_SECONDS_PER_SIM_MINUTE } from '@roomate/content';
import { coastTown } from '../../world/coast/CoastTown.tsx';
import { coastGroundY } from '../../world/coast/play/coastGround.ts';
import {
  CharacterEnvIntensity,
  OUTDOOR_ENV_INTENSITY,
} from '../../scene/lighting/characterEnv.ts';
import { Actors, act, lie, motionAt, stand, walk, type Cast } from '../cast.tsx';
import { filmSeconds } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

const SET_FROM = 137.2;
/** The district's minute when the set opens: 12:54, an outbound tram on its way in. */
const MINUTE_FROM = 1440 + 12 * 60 + 53.8;
/** The Boss's moment at the halt. */
const HALT_FROM = 159.4;
const HALT_TO = 163.6;
/** On the platform, his back to the track, the tram leaving behind him. */
const BOSS_HALT = { x: -13.5, z: L.platform.edgeZ + 1.0 } as const;
/** When the Freeloader's sunburn shows: after the tram, for the payoff. */
const BURNT_FROM = 163.6;

const SPOT = {
  billpayer: { x: -45.6, z: -32.7 },
  gymbro: { x: -43.1, z: -33.7 },
  towelFl: { x: -44.4, z: -35.4 },
  nightowl: { x: -41.4, z: -31.4 },
  boss: { x: -39.8, z: -35.8 },
  kiosk: { x: -22.4, z: -25.3 },
} as const;

function minuteAt(t: number): number {
  return MINUTE_FROM + (t - SET_FROM) / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
}

function ground(x: number, z: number, y: number): readonly [number, number, number] {
  return [x, coastGroundY(x, z) + y, z];
}

/** Facing from one spot to another. */
function toward(a: { x: number; z: number }, b: { x: number; z: number }): number {
  return Math.atan2(b.x - a.x, b.z - a.z);
}

/** Close on a face: from `dist` along the way he faces, at head height, a slow push. */
function faceShot(
  from: number,
  to: number,
  at: { x: number; z: number },
  facing: number,
  dist = 2.4,
  side = 0.35,
  eye = 1.3,
  aim = 1.14,
): Shot {
  const dx = Math.sin(facing);
  const dz = Math.cos(facing);
  const lx = Math.cos(facing);
  const lz = -Math.sin(facing);
  const y = coastGroundY(at.x, at.z);
  const cam = (d: number): readonly [number, number, number] => [
    at.x + dx * d + lx * side,
    y + eye,
    at.z + dz * d + lz * side,
  ];
  const look: readonly [number, number, number] = [at.x, y + aim, at.z];
  return {
    from,
    to,
    drift: 0.008,
    keys: [
      { t: from, pos: cam(dist), look, fov: 34 },
      { t: to, pos: cam(dist * 0.9), look, fov: 31 },
    ],
  };
}

/** Where the Freeloader stands once he is up off his towel. */
const FL_UP = { x: -44.6, z: -34.9 } as const;

const BP_FACING = toward(SPOT.billpayer, { x: -44.0, z: -35.6 });
const GB_FACING = toward(SPOT.gymbro, { x: -44.6, z: -31.4 });

const SHOTS: readonly Shot[] = [
  /* Snow to sunlight: in from over the sea, the beach, the town and the headland. */
  {
    from: 137.2,
    to: 142.8,
    keys: [
      { t: 137.2, pos: [40, 62, -150], look: [-30, 0, -20], fov: 46 },
      { t: 140.2, pos: [0, 30, -95], look: [-40, 0, -28], fov: 44 },
      { t: 142.8, pos: [-28, 9, -58], look: [-44, 0.6, -32], fov: 42 },
    ],
  },
  /* Calm: from the wet sand at the waterline, up the beach as they arrive. */
  {
    from: 142.8,
    to: 145.4,
    drift: 0.01,
    keys: [
      { t: 142.8, pos: [-38.5, 0.9, -45.2], look: [-44, 0.9, -31.5], fov: 46 },
      { t: 145.4, pos: [-39.2, 0.95, -44.4], look: [-44, 0.9, -32], fov: 42 },
    ],
  },
  faceShot(145.4, 148.55, SPOT.billpayer, BP_FACING, 2.4, -0.3),
  faceShot(148.55, 151.6, SPOT.gymbro, GB_FACING, 2.4, -0.2),
  /* Play: the Night Owl's phone, framing the Gym Bro's pose, then the sand. Again. */
  {
    from: 151.6,
    to: 157.2,
    keys: [
      { t: 151.6, pos: ground(-41.7, -31.7, 1.25), look: ground(-43.2, -33.8, 0.9), fov: 44 },
      { t: 154.0, pos: ground(-41.75, -31.75, 1.2), look: ground(-43.1, -33.9, 0.8), fov: 40 },
      { t: 157.2, pos: ground(-41.8, -31.8, 1.15), look: ground(-42.6, -33.6, 0.0), fov: 36 },
    ],
  },
  /* The Salty Gull: staff at the counter, the picture menu, a hungry customer. */
  {
    from: 157.2,
    to: 159.4,
    drift: 0.01,
    keys: [
      { t: 157.2, pos: [-18.4, 1.45, -28.4], look: [-22.4, 1.05, -24.6], fov: 46 },
      { t: 159.4, pos: [-18.9, 1.4, -27.9], look: [-22.4, 1.05, -24.6], fov: 42 },
    ],
  },
  /* The halt: the Boss on the platform, arms up, as the tram pulls out behind him. */
  {
    from: 159.4,
    to: 163.6,
    drift: 0.008,
    keys: [
      { t: 159.4, pos: [BOSS_HALT.x + 0.9, 1.95, BOSS_HALT.z + 3.6], look: [BOSS_HALT.x, 1.7, BOSS_HALT.z - 0.6], fov: 44 },
      { t: 163.6, pos: [BOSS_HALT.x + 0.5, 1.9, BOSS_HALT.z + 3.1], look: [BOSS_HALT.x, 1.7, BOSS_HALT.z - 0.6], fov: 40 },
    ],
  },
  /* Breathing room: the shore, the tower, the umbrellas, the halt beyond. */
  {
    from: 163.6,
    to: 166.2,
    drift: 0.006,
    keys: [
      { t: 163.6, pos: [3, 1.3, -42.6], look: [-16, 1.0, -22], fov: 50 },
      { t: 166.2, pos: [2.4, 1.3, -42.3], look: [-17, 1.0, -22], fov: 48 },
    ],
  },
  faceShot(166.2, 168.52, SPOT.gymbro, toward(SPOT.gymbro, FL_UP), 2.6, 0.55),
  faceShot(168.52, 172.0, FL_UP, toward(FL_UP, SPOT.gymbro), 2.5, -0.3, 0.95, 0.82),
  {
    from: 172.0,
    to: 175.2,
    drift: 0.01,
    keys: [
      { t: 172.0, pos: [-36, 3.2, -45], look: [-44, 0.8, -33], fov: 46 },
      { t: 175.2, pos: [-34, 6.0, -48], look: [-44, 0.8, -33], fov: 46 },
    ],
  },
];

function atHalt(t: number): boolean {
  return t >= HALT_FROM && t < HALT_TO;
}

function Towel({ x, z, colour, turn }: { x: number; z: number; colour: string; turn: number }): React.JSX.Element {
  return (
    <mesh position={[x, coastGroundY(x, z) + 0.012, z]} rotation={[-Math.PI / 2, 0, turn]} receiveShadow>
      <planeGeometry args={[0.95, 1.85]} />
      <meshStandardMaterial color={colour} roughness={0.95} />
    </mesh>
  );
}

function newCast(): Cast<Who> {
  return {
    freeloader: motionAt(-40, -26),
    gymbro: motionAt(-40, -26),
    billpayer: motionAt(-40, -26),
    nightowl: motionAt(-40, -26),
    boss: motionAt(-40, -26),
  };
}

const WHO: Readonly<Record<Who, Who>> = {
  freeloader: 'freeloader',
  gymbro: 'gymbro',
  billpayer: 'billpayer',
  nightowl: 'nightowl',
  boss: 'boss',
};

export function CoastSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const Scene = coastTown.Scene;
  const viewer = useMemo(() => ({ x: -40, z: -30 }), []);
  /* The district's clock starts where the film is when the set mounts, so a frame looked at alone matches the render. */
  const startMinute = useMemo(() => minuteAt(filmSeconds()) - 1440, []);

  const direct = (): void => {
    const t = filmSeconds();
    const { freeloader: fl, gymbro: gb, billpayer: bp, nightowl: no, boss } = cast;
    const arrive = (m: typeof fl, to: { x: number; z: number }, end: number, lag: number): void => {
      walk(m, t, 139.6 + lag, 144.6 + lag, [[-37.5 - lag, -24.5], [to.x, to.z]], end);
    };
    if (t < 145.4) {
      arrive(bp, SPOT.billpayer, BP_FACING, 0);
      arrive(gb, SPOT.gymbro, GB_FACING, 0.3);
      arrive(no, SPOT.nightowl, toward(SPOT.nightowl, SPOT.gymbro), 0.5);
      arrive(boss, SPOT.boss, toward(SPOT.boss, { x: -44, z: -40 }), 0.2);
      act(bp, null, 'neutral');
      act(gb, null, 'happy');
      act(no, null, 'happy');
      act(boss, null, 'happy');
    } else {
      stand(bp, SPOT.billpayer.x, SPOT.billpayer.z, BP_FACING);
      act(bp, t < 148.4 ? 'argue-point' : 'pose-arms-folded', 'frustrated');
      if (t < 166.2) {
        stand(gb, SPOT.gymbro.x, SPOT.gymbro.z, t < 151.6 ? GB_FACING : toward(SPOT.gymbro, SPOT.nightowl));
        act(gb, t < 151.6 ? 'hands-hips' : 'pose-flex', t < 151.6 ? 'smug' : 'happy');
      } else {
        stand(gb, SPOT.gymbro.x, SPOT.gymbro.z, toward(SPOT.gymbro, SPOT.towelFl));
        act(gb, t < 168.4 ? 'argue-point' : 'laugh', 'happy');
      }
      stand(no, SPOT.nightowl.x, SPOT.nightowl.z, toward(SPOT.nightowl, SPOT.gymbro));
      act(no, 'phone', 'happy');
      if (atHalt(t)) {
        stand(boss, BOSS_HALT.x, BOSS_HALT.z, 0);
        act(boss, 'cheer', 'happy');
      } else {
        stand(boss, SPOT.boss.x, SPOT.boss.z, toward(SPOT.boss, { x: -44, z: -40 }));
        act(boss, 'hands-hips', 'happy');
      }
    }
    /* The Freeloader: asleep in the sun all along, up for the kiosk, then the reveal. */
    if (t >= 157.2 && t < 159.6) {
      stand(fl, SPOT.kiosk.x, SPOT.kiosk.z, toward(SPOT.kiosk, { x: -18.6, z: -28.2 }));
      act(fl, 'listen', 'hungry');
    } else if (t >= BURNT_FROM) {
      stand(fl, FL_UP.x, FL_UP.z, toward(FL_UP, SPOT.gymbro));
      act(fl, t >= 168.52 ? 'talk' : 'caught-freeze', t >= 168.52 ? 'embarrassed' : 'surprised');
    } else {
      lie(fl, SPOT.towelFl.x, coastGroundY(SPOT.towelFl.x, SPOT.towelFl.z) + 0.02, SPOT.towelFl.z, Math.PI);
      act(fl, null, 'asleep');
    }
  };

  const lift = (k: Who, t: number): number => {
    const m = cast[k];
    if (k === 'boss' && atHalt(t)) return L.platform.height;
    if (m.rest !== null && m.rest !== undefined) return 0;
    return coastGroundY(m.x, m.z);
  };

  return (
    <FilmStage shots={SHOTS} tone="agx" exposure={1.0} far={2400}>
      <Scene minuteOfDay={startMinute} frozen={false} viewer={viewer} raccoon={null} />
      <Towel x={SPOT.billpayer.x - 0.2} z={-33.6} colour="#2f8f9c" turn={0.2} />
      <Towel x={SPOT.gymbro.x - 0.3} z={-34.4} colour="#e0533f" turn={0.5} />
      <Towel x={SPOT.towelFl.x} z={SPOT.towelFl.z - 0.9} colour="#f5b427" turn={-0.1} />
      <CharacterEnvIntensity value={OUTDOOR_ENV_INTENSITY}>
        <Actors
          cast={cast}
          who={WHO}
          direct={direct}
          lift={lift}
          present={(k, t) => !(k === 'nightowl' && t >= 151.6 && t < 157.2)}
          burn={(k, t) => (k === 'freeloader' && t >= BURNT_FROM ? 1 : 0)}
        />
      </CharacterEnvIntensity>
    </FilmStage>
  );
}
