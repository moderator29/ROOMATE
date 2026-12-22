/**
 * Draws one moment of the race: the real street behind, and the cast's own
 * frames walking over it. Everything is placed in metres along the
 * pavement, so his feet, her feet and the shopping share one ground.
 */

import { PLATE, SHOPPING_ART, STRIPS, type StripName } from './raceArt.ts';
import { lies, RACE, SHOPPING, wobble, type Race } from './raceRules.ts';

export interface Art {
  readonly plate: CanvasImageSource;
  readonly strips: Readonly<Record<StripName, CanvasImageSource>>;
  readonly shopping: readonly CanvasImageSource[];
}

export interface View {
  readonly width: number;
  readonly height: number;
  /** Screen pixels to a metre on the pavement. */
  readonly metre: number;
  /** Where the pavement under him is, down the screen. */
  readonly ground: number;
  /** Where he stands across the screen, 0 to 1, and she beside him. */
  readonly stands: number;
}

/** The armful, off his own middle: ahead of him, and up. */
const ARMS = { ahead: 0.36, up: 0.6 } as const;
/** She walks on the far side of him, a little up the picture. */
const FAR_SIDE = 0.09;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const held = (t: number): number => Math.min(1, Math.max(0, t));
const smooth = (t: number): number => held(t) * held(t) * (3 - 2 * held(t));

export function viewOf(width: number, height: number): View {
  const upright = height > width;
  const metre = upright ? Math.min(width / 2.5, height / 4.6) : Math.min(width / 5.2, height / 2.7);
  return { width, height, metre, ground: height * (upright ? 0.67 : 0.74), stands: upright ? 0.38 : 0.45 };
}

/** Which of his strips, and how far through it. */
function pose(race: Race): readonly [StripName, number] {
  switch (race.phase) {
    case 'ready':
    case 'home':
      return ['stand', 0];
    case 'walk':
      return ['walk', race.x / STRIPS.walk.stride];
    case 'run':
      return ['run', race.x / STRIPS.run.stride];
    case 'steady':
      return ['stand', 0];
    case 'fall':
      return ['fall', held(race.since / RACE.falls) * 0.999];
    case 'gather':
      return ['pick', race.since / RACE.picks];
  }
}

function strip(
  ctx: CanvasRenderingContext2D,
  art: Art,
  view: View,
  name: StripName,
  through: number,
  x: number,
  y: number,
): void {
  const { frames, box, foot, metre } = STRIPS[name];
  const at = Math.floor((through - Math.floor(through)) * frames);
  const scale = view.metre / metre;
  ctx.drawImage(
    art.strips[name],
    at * box[0],
    0,
    box[0],
    box[1],
    x - foot[0] * scale,
    y - foot[1] * scale,
    box[0] * scale,
    box[1] * scale,
  );
}

interface Spot {
  readonly x: number;
  readonly up: number;
  readonly turn: number;
}

/** Where a thing is in the armful, leaning further the higher it stands. */
function carried(race: Race, index: number, moving: number): Spot {
  const gone = wobble(race);
  const sway = Math.sin(race.time * 11) * gone * 0.16 + gone * gone * 0.12;
  const under = SHOPPING_ART.slice(0, index).reduce((sum, one) => sum + one.tall, 0);
  return {
    x: race.x + ARMS.ahead - Math.sin(sway) * under + Math.sin(race.time * 17 + index) * gone * 0.02,
    up: ARMS.up + under * Math.cos(sway) + moving,
    turn: -sway * (1 + index * 0.25),
  };
}

/** Off the top of the armful, over, and one small bounce. */
function falling(race: Race, index: number): Spot {
  const from = carried({ ...race, ran: RACE.drops, x: race.fell }, index, 0);
  const t = held((race.since - index * 0.05) / (RACE.falls * 0.8));
  const to = lies(race.fell, index) + ARMS.ahead + 0.5;
  const bounce = t < 0.7 ? 0 : Math.sin(((t - 0.7) / 0.3) * Math.PI) * 0.08;
  const fall = held(t / 0.7);
  return {
    x: mix(from.x, to, smooth(t)),
    up: Math.max(0, from.up + 1.1 * fall - (from.up + 1.1) * fall * fall) + bounce,
    turn: (index % 2 === 0 ? 1 : -1) * smooth(t) * Math.PI * 0.5,
  };
}

function spotOf(race: Race, index: number, bob: number): Spot {
  if (race.phase === 'fall') return falling(race, index);
  if (race.phase !== 'gather') return carried(race, index, bob);
  const lain = falling({ ...race, since: RACE.falls }, index);
  const into = held((race.since / RACE.picks - index - 0.45) / 0.45);
  const arms = carried(race, index, 0);
  const t = smooth(into);
  return {
    x: mix(lain.x, arms.x, t),
    up: mix(lain.up, arms.up, t) + Math.sin(t * Math.PI) * 0.15,
    turn: mix(lain.turn, arms.turn, t),
  };
}

export function paint(ctx: CanvasRenderingContext2D, art: Art, view: View, race: Race): void {
  const { width, metre, ground } = view;
  const left = race.x - (width * view.stands) / metre;
  const across = (x: number): number => (x - left) * metre;

  const scale = metre / PLATE.metre;
  ctx.drawImage(
    art.plate,
    across(0) - PLATE.start * scale,
    ground - PLATE.ground * scale,
    PLATE.width * scale,
    PLATE.height * scale,
  );

  const lady = race.phase === 'ready' || race.lady >= RACE.course ? 'ladyStands' : 'lady';
  strip(ctx, art, view, lady, race.lady / STRIPS.lady.stride, across(race.lady), ground - FAR_SIDE * metre);

  const [name, through] = pose(race);
  strip(ctx, art, view, name, through, across(race.x), ground);

  const stepping = race.phase === 'walk' || race.phase === 'run';
  const bob = stepping ? Math.abs(Math.sin(through * Math.PI * 2)) * (race.phase === 'run' ? 0.05 : 0.018) : 0;
  SHOPPING.forEach((_, index) => {
    const picture = art.shopping[index];
    const shape = SHOPPING_ART[index];
    if (picture === undefined || shape === undefined) return;
    const spot = spotOf(race, index, bob);
    const [w, h] = [shape.wide * metre, shape.high * metre];
    ctx.save();
    ctx.translate(across(spot.x), ground - (spot.up + shape.high / 2) * metre);
    ctx.rotate(spot.turn);
    ctx.drawImage(picture, -w / 2, -h / 2, w, h);
    ctx.restore();
  });
}
