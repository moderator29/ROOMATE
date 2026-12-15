/**
 * The characters showcase's script (`Showcase.tsx`): what every raccoon is
 * doing at each second, as plain functions on `Motion` refs and duet stages.
 * Pure, so the film tool can run the same script to build the showcase's
 * soundtrack (`tools/audio/film-sound.ts`).
 */

import type { CharacterClip, CharacterId, Expression } from '@roomate/content';
import type { Motion } from '../scene/motion.ts';
import { DuetStage } from '../scene/duet/duetStage.ts';

export type Who = 'a' | 'b' | 'c' | 'd';
export const CAST: Readonly<Record<Who, CharacterId>> = {
  a: 'billpayer',
  b: 'freeloader',
  c: 'student',
  d: 'boss',
};
export const WHO: readonly Who[] = ['a', 'b', 'c', 'd'];

export type Cast = Record<Who, Motion>;

const FACES: readonly Expression[] = [
  'neutral',
  'happy',
  'surprised',
  'angry',
  'embarrassed',
  'sad',
  'smug',
  'hungry',
];

function place(m: Motion, x: number, z: number, facing: number): void {
  m.x = x;
  m.z = z;
  m.facing = facing;
  m.speed = 0;
  m.action = null;
}

function act(m: Motion, clip: CharacterClip | null, expression: Expression | null = null): void {
  m.clip = clip;
  m.expression = expression;
}

/** Walks from one spot to another between two times, facing the way he goes. */
function walk(
  m: Motion,
  t: number,
  t0: number,
  t1: number,
  from: readonly [number, number],
  to: readonly [number, number],
): void {
  const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  m.x = from[0] + dx * u;
  m.z = from[1] + dz * u;
  m.facing = Math.atan2(dx, dz);
  m.speed = u < 1 ? Math.hypot(dx, dz) / (t1 - t0) : 0;
  m.action = null;
}

/** Points a raccoon at a spot. */
function face(m: Motion, x: number, z: number): void {
  m.facing = Math.atan2(x - m.x, z - m.z);
}

export interface Duets {
  readonly caught: DuetStage;
  readonly five: DuetStage;
  readonly hug: DuetStage;
  readonly argue: DuetStage;
}

/** The script: what every raccoon is doing at second `t`. */
export function direct(t: number, m: Cast, duets: Duets, started: Set<string>): void {
  const once = (key: string, start: () => void): void => {
    if (started.has(key)) return;
    started.add(key);
    start();
  };
  const { a, b, c, d } = m;

  if (t < 7) {
    /* Shot 1: three faces, side by side, cycling together. */
    place(a, -0.62, 0.6, 0.12);
    place(c, 0, 0.75, 0);
    place(b, 0.62, 0.6, -0.12);
    place(d, 6, -2.6, 0);
    WHO.slice(0, 3).forEach((who, i) => {
      const beat = Math.floor((t - 0.4 - i * 0.07) / 0.78);
      const expression =
        beat < 0 ? 'neutral' : (FACES[Math.min(beat, FACES.length - 1)] ?? 'neutral');
      act(m[who], t > 6.25 ? 'laugh' : null, t > 6.25 ? 'happy' : expression);
    });
    act(d, null);
    return;
  }

  if (t < 17) {
    /* Shot 2: 3am, the kitchen thief. */
    if (t < 7.7) {
      place(b, -2.45, -1.75, Math.PI * 0.85);
      b.action = 'eat';
      act(b, null, 'happy');
      walk(a, t, 7, 7.7, [-0.3, -1.4], [-1.05, -1.75]);
      act(a, null, 'neutral');
    } else {
      once('caught', () => {
        b.action = null;
        duets.caught.start('caught', b, a);
      });
    }
    b.sauce = 1;
    place(c, 3.4, -2.6, 0);
    place(d, 3.8, -2.6, 0);
    act(c, null);
    act(d, null);
    return;
  }
  b.sauce = 0;

  if (t < 22.4) {
    /* Shot 3: the slip, and everybody's opinion of it. */
    if (duets.caught.playing !== null) duets.caught.stop(b, a);
    if (t < 18) {
      walk(c, t, 17, 18, [1.2, -1.6], [0.2, 0.4]);
      act(c, null);
    } else {
      place(c, 0.2, 0.4, Math.atan2(-1, 2));
      act(c, 'slip-fall');
    }
    place(a, -1.3, -0.55, 0);
    face(a, 0.2, 0.4);
    act(a, t > 18.5 ? 'laugh' : null, t > 18.5 ? 'happy' : null);
    place(b, -0.45, -1.3, 0);
    face(b, 0.2, 0.4);
    act(b, t > 18.7 ? 'facepalm' : null);
    place(d, 1.75, -0.25, 0);
    face(d, 0.2, 0.4);
    act(d, t > 18.15 ? (t > 19.7 ? 'laugh' : 'react-jump') : null);
    return;
  }

  if (t < 26.6) {
    /* Shot 4: a high five, a hug. */
    once('pairs', () => {
      place(a, -1.45, 0.25, Math.PI / 2);
      place(c, -0.55, 0.25, -Math.PI / 2);
      place(b, 0.55, 0.05, Math.PI / 2);
      place(d, 1.1, 0.05, -Math.PI / 2);
      duets.five.start('high-five', a, c);
      duets.hug.start('hug', b, d);
    });
    return;
  }

  /* Shot 5: a row, and the room's reaction to it. */
  once('row', () => {
    for (const stage of [duets.five, duets.hug]) {
      if (stage.playing !== null) stage.stop(a, c);
    }
    act(b, null);
    act(d, null);
    place(b, -0.25, -0.35, Math.PI / 2);
    place(d, 0.8, -0.35, -Math.PI / 2);
    duets.argue.start('argue', b, d);
  });
  place(a, -1.55, 0.35, 0.5);
  act(a, t > 27.2 ? 'eye-roll' : null);
  place(c, 1.75, 0.45, -0.5);
  act(c, t > 26.9 ? 'fake-call' : null);
}

export function newDuets(): Duets {
  return {
    caught: new DuetStage(),
    five: new DuetStage(),
    hug: new DuetStage(),
    argue: new DuetStage(),
  };
}

/** One frame of the showcase: the script at `t`, then the duets moved on by `delta`. */
export function runShowcase(
  t: number,
  delta: number,
  cast: Cast,
  duets: Duets,
  started: Set<string>,
): void {
  direct(t, cast, duets, started);
  duets.caught.update(delta, cast.b, cast.a);
  duets.five.update(delta, cast.a, cast.c);
  duets.hug.update(delta, cast.b, cast.d);
  duets.argue.update(delta, cast.b, cast.d);
}
