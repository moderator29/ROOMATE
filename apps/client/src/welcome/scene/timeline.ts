/**
 * The seafront's clock, as pure functions of the scene's time.
 *
 * Nothing here keeps state: the tram, the crossing lamps and the barrier arms
 * are all read from one number, so a frame can never show the arms up while
 * the tram is on the deck, and a test can ask any second of the loop.
 */

import { FRONT_DOOR } from '@roomate/content';

export interface TramState {
  /** The nose's position along the track, in metres from the crossing. */
  readonly nose: number;
  /** +1 runs left to right, -1 right to left. Alternates every loop. */
  readonly heading: 1 | -1;
  /** True while any part of the tram is inside its run. */
  readonly running: boolean;
}

export interface CrossingState {
  /** True while the lamps flash and the bell would ring. */
  readonly warning: boolean;
  /** 0 is up, 1 is fully down. Eased in and out. */
  readonly barrier: number;
  /** Which of the two lamps is lit: 0, 1, or -1 for neither. */
  readonly lamp: 0 | 1 | -1;
}

const SPEED = (FRONT_DOOR.tramRunMetres * 2) / FRONT_DOOR.tramCrossSeconds;

function smooth(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
}

/** Where the tram is at `seconds` into the scene. */
export function tramAt(seconds: number): TramState {
  const loop = Math.floor(seconds / FRONT_DOOR.tramLoopSeconds);
  const into = seconds - loop * FRONT_DOOR.tramLoopSeconds;
  const heading: 1 | -1 = loop % 2 === 0 ? 1 : -1;
  const travelled = into * SPEED;
  const span = FRONT_DOOR.tramRunMetres * 2 + FRONT_DOOR.tramLengthMetres;
  const running = travelled <= span;
  const along = -FRONT_DOOR.tramRunMetres + Math.min(travelled, span);
  return { nose: along * heading, heading, running };
}

/**
 * The seconds, inside the current loop, when the tram first reaches the deck
 * and when its tail leaves it.
 */
function occupied(): { readonly enter: number; readonly leave: number } {
  const half = FRONT_DOOR.crossingHalfWidth;
  const enter = (FRONT_DOOR.tramRunMetres - half) / SPEED;
  const leave = (FRONT_DOOR.tramRunMetres + half + FRONT_DOOR.tramLengthMetres) / SPEED;
  return { enter, leave };
}

/** What the level crossing is doing at `seconds` into the scene. */
export function crossingAt(seconds: number): CrossingState {
  const loopStart =
    Math.floor(seconds / FRONT_DOOR.tramLoopSeconds) * FRONT_DOOR.tramLoopSeconds;
  const into = seconds - loopStart;
  const { enter, leave } = occupied();
  const warnFrom = enter - FRONT_DOOR.warnLeadSeconds;
  const warnTo = leave + FRONT_DOOR.warnTailSeconds;
  const warning = into >= warnFrom && into <= warnTo;
  /* The arms start down a second after the lamps, and are fully down well
     before the tram arrives; they lift once the lamps stop. */
  const downFrom = warnFrom + 1;
  const barrier =
    into < warnTo
      ? smooth((into - downFrom) / FRONT_DOOR.barrierSeconds)
      : 1 - smooth((into - warnTo) / FRONT_DOOR.barrierSeconds);
  const lamp: 0 | 1 | -1 = warning
    ? Math.floor((into - warnFrom) / (FRONT_DOOR.lampFlashSeconds / 2)) % 2 === 0
      ? 0
      : 1
    : -1;
  return { warning, barrier: Math.max(0, barrier), lamp };
}

/** The seconds into the loop when the tram's nose reaches the crossing. */
export function tramArrivesAt(): number {
  return occupied().enter;
}
