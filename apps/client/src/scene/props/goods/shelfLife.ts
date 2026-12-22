/**
 * How the small live things on a shelf move, as plain numbers: a hung price
 * card that somebody's passing sets swinging, and a fly on the fruit.
 */

export interface Swinging {
  /** Radians out from the shelf, and how fast that is changing. */
  angle: number;
  speed: number;
}

/** The card's own swing: how hard it is pulled back, and how soon it settles. */
const PULL = 60;
const SETTLE = 1.5;
/** What a passer's own speed gives it, and the most it ever swings. */
const PUSH = 0.9;
const MOST = 0.6;

/** One step of the card. `draught` is how fast somebody close by is moving, in metres a second. */
export function swingOn(card: Swinging, draught: number, seconds: number): void {
  /* In small steps, so a slow frame does not throw it. */
  for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 120) {
    const step = Math.min(left, 1 / 120);
    /* A push, not a lean: it is given only as the card comes through the middle. */
    const push = Math.abs(card.angle) < 0.05 ? Math.sign(card.speed || 1) * draught * PUSH * 8 : 0;
    card.speed += (push - PULL * card.angle - SETTLE * card.speed) * step;
    card.angle = Math.max(-MOST, Math.min(MOST, card.angle + card.speed * step));
  }
  if (draught === 0 && Math.abs(card.angle) < 0.002 && Math.abs(card.speed) < 0.02) {
    card.angle = 0;
    card.speed = 0;
  }
}

/** Seconds of one round: it sits, then goes once round the bowl to another place on the rim. */
const ROUND = 6.5;
const FLIGHT = 1.6;

/** Where the fly is at `seconds`, from the middle of the bowl's rim, whose radius is 1; and whether it sits. */
export function flyAt(seconds: number): {
  readonly at: readonly [x: number, up: number, z: number];
  readonly sits: boolean;
} {
  const round = Math.floor(seconds / ROUND);
  const into = seconds - round * ROUND;
  const seat = (n: number): number => n * 2.4;
  const flown = Math.max(0, into - (ROUND - FLIGHT)) / FLIGHT;
  const eased = flown * flown * (3 - 2 * flown);
  const angle = seat(round) + eased * (Math.PI * 2 + 2.4);
  const out = 1 + Math.sin(eased * Math.PI) * 0.5;
  const up = Math.sin(eased * Math.PI) * (0.8 + 0.25 * Math.sin(flown * 21));
  return { at: [Math.cos(angle) * out, up, Math.sin(angle) * out], sits: flown === 0 };
}
