/**
 * What the hall and the raccoon standing in it tell each other, once a frame.
 *
 * One object a stage, written and read inside the render loop, so nothing
 * here causes a render: when he landed, where his feet are, whether he is
 * looking at the meter, and how far up the lamp is.
 */

import { Vector3 } from 'three';

export interface HallCues {
  /** The stage's clock when he landed, or null while nobody stands here. */
  landedAt: number | null;
  /** The stage's clock when he was told to go, or null. */
  leavingAt: number | null;
  /** Heel and toe of each foot in the world: left heel, left toe, right heel, right toe. */
  readonly feet: readonly [Vector3, Vector3, Vector3, Vector3];
  /** False until the feet have been read once: no foot, no shadow. */
  standing: boolean;
  /** He is looking at the meter, and it is running. */
  metering: boolean;
}

export function createHallCues(): HallCues {
  return {
    landedAt: null,
    leavingAt: null,
    feet: [new Vector3(), new Vector3(), new Vector3(), new Vector3()],
    standing: false,
    metering: false,
  };
}

/** How far through its small shuffle the box of socks is, 0 while it keeps still. */
export function shuffleAt(
  clock: number,
  box: { readonly first: number; readonly every: number; readonly for: number },
): number {
  const into = (clock - box.first) % box.every;
  return clock < box.first || into > box.for ? 0 : into / box.for;
}

/**
 * The lamp's level through a hand-over: down as he goes, up with a small
 * overshoot as the next one lands, and up regardless if the next is slow to
 * load, so the hall is never left dark.
 */
export function lampAt(
  clock: number,
  cues: Pick<HallCues, 'landedAt' | 'leavingAt'>,
  dip: { readonly out: number; readonly wait: number; readonly back: number; readonly low: number },
): number {
  const { leavingAt, landedAt } = cues;
  if (leavingAt === null) return 1;
  const ease = (x: number): number => x * x * (3 - 2 * x);
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  const down = ease(clamp((clock - leavingAt) / dip.out));
  const upFrom = Math.min(leavingAt + dip.out + dip.wait, landedAt ?? Number.POSITIVE_INFINITY);
  const up = clamp((clock - upFrom) / dip.back);
  const swell = 1 + Math.sin(Math.PI * up) * 0.1;
  return 1 - (1 - dip.low) * down * (1 - ease(up) * swell);
}
