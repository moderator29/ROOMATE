/**
 * 181.6 to 194.0 s: home. Number 14 under snow again, the crew off the
 * plane and out of the car, still in holiday mode. The Freeloader, a tomato
 * from the beach, steams in the cold, says snow is nature's after-sun and
 * falls backwards into the pile the street keeps by the kerb. Same time
 * next year, the Boss's arm round everybody, and the end gag: the Gym Bro
 * sets the suitcase down on the step and it bursts again.
 *
 * The street is the game's winter Row (`WinterRow`) with its own snow pile
 * (`SnowPile`, the one the street comedy lands people in); the car is the
 * crew's (`FilmCar`), parked where it left from.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, type Group, type Sprite, SpriteMaterial } from 'three';
import type { HeroCarRig } from '../../world/vehicles/hero/heroCar.ts';
import { SnowPile } from '../../world/winter/StreetStory.tsx';
import { Actors, act, lie, motionAt, stand, walk, type Cast } from '../cast.tsx';
import { filmSeconds, smooth } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';
import { FilmCar } from '../props/FilmCar.tsx';
import { Suitcase } from '../props/Suitcase.tsx';
import { KERB_CAR } from './KerbSet.tsx';
import { WinterRow } from './WinterRow.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

/** The pavement's top, where everyone stands, metres. */
const PAVEMENT_Y = 0.12;
/** The street's snow pile by the kerb (`STREET_SCENE.pile`). */
const PILE = { x: -14.3, z: 19.3, radius: 0.75 } as const;
/** The top of the pile, where his head lands. */
const PILE_TOP = 0.36;
/** The step of Number 14, where the case goes down. */
const CASE = { x: -19.45, z: 17.5 } as const;

const FALL = 184.6;
const DOWN = FALL + 0.7;
const SET_DOWN = 191.4;
const BURST = 192.15;

/** Where each stands for the goodbye, faces to the street. */
const MARK: Readonly<Record<Who, { x: number; z: number }>> = {
  boss: { x: -17.2, z: 18.2 },
  billpayer: { x: -16.2, z: 18.45 },
  nightowl: { x: -18.15, z: 18.35 },
  gymbro: { x: -18.75, z: 18.0 },
  freeloader: { x: -15.3, z: 18.85 },
};

const FACE_STREET = 0;
/** The car, parked along the kerb past the pile, out of the doorstep's way. */
const PARKED_X = -9.6;

/** A face from the street side: `at` his spot, the lens `dist` out, a slow push. */
function faceShot(
  from: number,
  to: number,
  at: { x: number; z: number },
  facing: number,
  dist: number,
  side: number,
  y = PAVEMENT_Y,
): Shot {
  const dx = Math.sin(facing);
  const dz = Math.cos(facing);
  const lx = Math.cos(facing);
  const lz = -Math.sin(facing);
  const cam = (d: number): readonly [number, number, number] => [
    at.x + dx * d + lx * side,
    y + 1.28,
    at.z + dz * d + lz * side,
  ];
  const look: readonly [number, number, number] = [at.x, y + 1.1, at.z];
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

const SHOTS: readonly Shot[] = [
  /* Home: the Row in snow, the car at the kerb, five sunglasses out of it. */
  {
    from: 181.6,
    to: 184.2,
    drift: 0.02,
    keys: [
      { t: 181.6, pos: [-6.5, 5.2, 28.5], look: [-16.2, 1.0, 18.8], fov: 44 },
      { t: 184.2, pos: [-8.6, 3.2, 26.0], look: [-16.0, 1.0, 18.9], fov: 42 },
    ],
  },
  /* The Freeloader, steaming: the line, and backwards into the pile. */
  {
    from: 184.2,
    to: 187.0,
    keys: [
      { t: 184.2, pos: [-13.4, 1.45, 23.4], look: [-14.6, 0.95, 19.6], fov: 40 },
      { t: 185.6, pos: [-13.6, 1.6, 22.4], look: [-14.4, 0.6, 19.4], fov: 40 },
      { t: 187.0, pos: [-13.7, 1.7, 21.6], look: [-14.3, 0.45, 19.5], fov: 38 },
    ],
  },
  faceShot(187.0, 188.9, MARK.billpayer, FACE_STREET, 2.3, 0.25),
  /* The goodbye: the Boss's arm round everybody, on the step. */
  {
    from: 188.9,
    to: 191.6,
    drift: 0.01,
    keys: [
      { t: 188.9, pos: [-16.9, 1.6, 23.1], look: [-17.1, 1.0, 18.3], fov: 42 },
      { t: 191.6, pos: [-17.0, 1.55, 22.5], look: [-17.1, 1.0, 18.3], fov: 40 },
    ],
  },
  /* The case goes down on the step. It bursts: from its open side, so the lid flies up behind it. */
  {
    from: 191.6,
    to: 193.0,
    keys: [
      { t: 191.6, pos: [-20.7, 1.2, 19.0], look: [-19.3, 0.55, 17.6], fov: 48 },
      { t: 193.0, pos: [-20.55, 1.15, 18.85], look: [-19.3, 0.6, 17.6], fov: 45 },
    ],
  },
];

/* The reaction: the Bill-Payer, who said four days, pack light. */
const REACTION = faceShot(193.0, 194.0, MARK.billpayer, Math.PI * 0.12, 1.9, 0.1);

const ALL_SHOTS: readonly Shot[] = [...SHOTS, REACTION];

/* ----------------------------------------------------------------- steam */

const PUFFS = 14;

/** A soft white puff, drawn once. */
function puffTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  if (g !== null) {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

/**
 * Steam off a sunburnt raccoon in the cold: puffs rising from him on a fixed
 * cycle, each its own age from the film clock, heavier the moment he lands
 * in the snow (`hiss`).
 */
function Steam({
  source,
  hiss,
}: {
  readonly source: () => { x: number; y: number; z: number };
  readonly hiss: number;
}): React.JSX.Element {
  const texture = useMemo(puffTexture, []);
  const materials = useMemo(
    () =>
      Array.from(
        { length: PUFFS },
        () =>
          new SpriteMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            opacity: 0,
          }),
      ),
    [texture],
  );
  const sprites = useRef<(Sprite | null)[]>([]);
  const group = useRef<Group>(null);
  useFrame(() => {
    const t = filmSeconds();
    const at = source();
    group.current?.position.set(at.x, at.y, at.z);
    const burst = smooth(t, hiss, hiss + 0.15) * (1 - smooth(t, hiss + 0.6, hiss + 2.4));
    for (let i = 0; i < PUFFS; i += 1) {
      const sprite = sprites.current[i];
      const material = materials[i];
      if (sprite === null || sprite === undefined || material === undefined) continue;
      const period = 1.6 + (i % 4) * 0.25;
      const age = (((t + i * 0.37) % period) + period) % period;
      const u = age / period;
      const spread = 0.18 + burst * 0.25;
      const angle = i * 2.399;
      sprite.position.set(
        Math.cos(angle) * spread * (0.4 + u),
        u * (0.9 + burst * 0.6),
        Math.sin(angle) * spread * (0.4 + u),
      );
      const size = 0.22 + u * (0.45 + burst * 0.4);
      sprite.scale.set(size, size, 1);
      material.opacity = Math.sin(u * Math.PI) * (0.22 + burst * 0.4);
    }
  });
  return (
    <group ref={group}>
      {materials.map((material, i) => (
        <sprite
          key={material.uuid}
          material={material}
          ref={(s) => {
            sprites.current[i] = s;
          }}
        />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ set */

function newCast(): Cast<Who> {
  return {
    freeloader: motionAt(0, 0),
    gymbro: motionAt(0, 0),
    billpayer: motionAt(0, 0),
    nightowl: motionAt(0, 0),
    boss: motionAt(0, 0),
  };
}

const WHO: Readonly<Record<Who, Who>> = {
  freeloader: 'freeloader',
  gymbro: 'gymbro',
  billpayer: 'billpayer',
  nightowl: 'nightowl',
  boss: 'boss',
};

const VIEWER = { x: -16.4, z: 19.6 } as const;

const parked = (): { x: number; z: number; heading: number; rolled: number } => ({
  x: PARKED_X,
  z: KERB_CAR.z,
  heading: KERB_CAR.heading,
  rolled: 0,
});

const shut = (): { fl: number; fr: number; rl: number; rr: number } => ({
  fl: 0,
  fr: 0,
  rl: 0,
  rr: 0,
});

export function SnowSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const lid = useRef(0.08);
  const squash = useRef(1);
  const toaster = useRef(true);
  const car = useRef<HeroCarRig | null>(null);

  const direct = (): void => {
    const t = filmSeconds();
    const { freeloader: fl, gymbro: gb, billpayer: bp, nightowl: no, boss } = cast;
    /* Out of the car and up the pavement, in a straggle. */
    const arrive = (m: typeof fl, k: Who, lag: number): void => {
      const to = MARK[k];
      walk(
        m,
        t,
        181.6 + lag,
        183.8 + lag,
        [
          /* In the order they end up, so nobody crosses anybody on the way. */
          [to.x + 1.4, 19.75],
          [to.x, to.z],
        ],
        FACE_STREET,
      );
    };
    arrive(boss, 'boss', 0);
    arrive(bp, 'billpayer', 0.3);
    arrive(no, 'nightowl', 0.6);
    arrive(gb, 'gymbro', 0.15);
    act(no, t < 188.9 ? 'look-around' : null, 'happy');

    /* The Freeloader: stiff, steaming, then backwards into the pile, blissful. */
    if (t < FALL) {
      walk(
        fl,
        t,
        181.6,
        184.0,
        [
          [-13.8, 19.9],
          [PILE.x - 0.1, PILE.z - 0.55],
        ],
        Math.PI * 0.1,
      );
      act(fl, t < 184.0 ? null : 'talk', 'embarrassed');
    } else if (t < DOWN) {
      stand(fl, PILE.x - 0.1, PILE.z - 0.55, Math.PI * 0.1);
      act(fl, 'slip-fall', 'happy');
    } else {
      lie(fl, PILE.x, PILE_TOP, PILE.z + 0.15, Math.PI + 0.1);
      act(fl, null, t < 187.4 ? 'happy' : 'asleep');
    }

    act(
      bp,
      t >= 187.0 && t < 188.9 ? 'talk' : t >= BURST ? 'facepalm' : null,
      t >= BURST ? 'frustrated' : 'happy',
    );
    if (t >= 188.9) {
      stand(boss, MARK.boss.x, MARK.boss.z, FACE_STREET);
      act(boss, t < BURST ? 'hug' : 'double-take', t < BURST ? 'happy' : 'surprised');
    } else {
      act(boss, null, 'happy');
    }

    /* The Gym Bro: the case down on the step, a pat for a job well done. Then not. */
    if (t >= 190.4 && t < 191.0) {
      walk(gb, t, 190.4, 191.0, [
        [MARK.gymbro.x, MARK.gymbro.z],
        [CASE.x + 0.35, CASE.z + 0.7],
      ]);
    } else if (t >= 191.0) {
      stand(gb, CASE.x + 0.35, CASE.z + 0.7, Math.PI - 0.35);
      act(
        gb,
        t < BURST ? 'load-bag' : t < BURST + 0.9 ? 'react-jump' : 'shrug',
        t < BURST ? 'happy' : 'surprised',
      );
    } else {
      act(gb, null, 'happy');
    }
    lid.current = t < BURST ? 0.08 : 0.08 + smooth(t, BURST, BURST + 0.18) * 0.92;
    squash.current = t < BURST ? 1 : 1 - smooth(t, BURST, BURST + 0.25);
  };

  const lift = (k: Who): number => {
    const m = cast[k];
    return m.rest !== null && m.rest !== undefined ? 0 : PAVEMENT_Y;
  };

  /* The steam comes off the Freeloader: his chest, or the pile once he is in it. */
  const steamFrom = (): { x: number; y: number; z: number } => {
    const m = cast.freeloader;
    return m.rest === null || m.rest === undefined
      ? { x: m.x, y: PAVEMENT_Y + 0.75, z: m.z }
      : { x: m.x, y: PILE_TOP + 0.2, z: m.z };
  };

  return (
    <FilmStage shots={ALL_SHOTS} tone="agx" exposure={1.0}>
      <WinterRow hour={15.4} viewer={VIEWER}>
        <FilmCar pose={parked} doors={shut} rigRef={car} />
        <SnowPile x={PILE.x} z={PILE.z} radius={PILE.radius} />
        <CaseOnStep lid={lid} squash={squash} toaster={toaster} />
        <Steam source={steamFrom} hiss={DOWN} />
        <Actors
          cast={cast}
          who={WHO}
          direct={direct}
          lift={lift}
          burn={(k) => (k === 'freeloader' ? 1 : 0)}
        />
      </WinterRow>
    </FilmStage>
  );
}

/** The case, set down on the step when the Gym Bro puts it there. */
function CaseOnStep({
  lid,
  squash,
  toaster,
}: {
  readonly lid: { readonly current: number };
  readonly squash: { readonly current: number };
  readonly toaster: { readonly current: boolean };
}): React.JSX.Element {
  const group = useRef<Group>(null);
  useFrame(() => {
    const g = group.current;
    if (g === null) return;
    const t = filmSeconds();
    g.visible = t >= SET_DOWN - 0.8;
    g.position.y = PAVEMENT_Y + (1 - smooth(t, SET_DOWN - 0.6, SET_DOWN)) * 0.35;
  });
  return (
    <group ref={group}>
      <Suitcase
        position={[CASE.x, 0, CASE.z]}
        rotation={0.25}
        lidRef={lid}
        squashRef={squash}
        toasterRef={toaster}
      />
    </group>
  );
}
