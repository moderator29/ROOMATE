/**
 * The skating lane on The Green's frozen lake: the ground a game of bathtubs
 * is steered on. The lake, the tubs, the ducks and the jetty are this
 * place's; the rules of the game are its own (`docs/team/t23/games.md`).
 *
 * Everything but `through` is in the district's own metres. A facing is a
 * turn about y, 0 looking along +z.
 */

import { GREEN_JETTY, GREEN_PLAN, GREEN_WINTER, greenPoint, type GreenPoint } from './theGreen.js';
import { greenCurve, greenHouse, type GreenSpot } from './greenLines.js';

/** The lane's middle in `[ahead, right]` metres and its width there, in the order it is skated. */
const THROUGH: readonly { readonly at: GreenPoint; readonly width: number }[] = [
  /* Off the jetty and down to the ducks' hole. */
  { at: [46, -11], width: 5 },
  { at: [39, -6.6], width: 5 },
  { at: [34.2, -2.8], width: 5 },
  { at: [30.2, -3.6], width: 5.6 },
  { at: [29.2, -7.8], width: 5.6 },
  { at: [33, -13.2], width: 5 },
  /* The long straight, along the left bank and under the bridge. */
  { at: [43, -19], width: 5 },
  { at: [56, -22.8], width: 5 },
  { at: [69, -23.6], width: 5 },
  { at: [80, -22.4], width: 5 },
  /* Round behind the islet, and home past the deck. */
  { at: [87, -17], width: 5 },
  { at: [88.4, -9], width: 5 },
  { at: [84, -1.4], width: 5 },
  { at: [76, 2.4], width: 5 },
  { at: [66, 0], width: 5 },
  { at: [55.5, -8], width: 5 },
];

export interface RinkPoint extends GreenSpot {
  readonly width: number;
}

/** Points drawn between two of the lane's own. */
const EACH = 8;

function lane(): readonly RinkPoint[] {
  const line = greenCurve(
    THROUGH.map(({ at }) => greenPoint(at)),
    true,
    EACH,
  );
  return line.map((p, i) => {
    const from = THROUGH[Math.floor(i / EACH)];
    const to = THROUGH[(Math.floor(i / EACH) + 1) % THROUGH.length];
    const t = (i % EACH) / EACH;
    const a = from?.width ?? 0;
    return { ...p, width: a + ((to?.width ?? a) - a) * t };
  });
}

/** A box on the lake nothing skates through, turned about y. */
export interface RinkBox extends GreenSpot {
  readonly turn: number;
  /** Across its own x, and along its own z. */
  readonly width: number;
  readonly depth: number;
}

function boxes(): readonly RinkBox[] {
  const house = greenHouse();
  const { deck } = GREEN_PLAN.boathouse;
  const out = GREEN_JETTY.to - GREEN_JETTY.from;
  return [
    { ...house.world(0, deck.depth / 2), turn: house.turn, width: deck.width, depth: deck.depth },
    {
      ...house.world(GREEN_JETTY.x, GREEN_JETTY.from + out / 2),
      turn: house.turn,
      width: GREEN_JETTY.width,
      depth: out,
    },
  ];
}

/** A tub's place at the jetty: two a side, bows out. */
function boarding(): readonly (GreenSpot & { readonly facing: number })[] {
  const house = greenHouse();
  const aside = GREEN_JETTY.width / 2 + 0.75;
  return [
    [-aside, 9.3],
    [aside, 9.3],
    [-aside, 6.9],
    [aside, 6.9],
  ].map(([x = 0, z = 0]) => ({ ...house.world(GREEN_JETTY.x + x, z), facing: house.turn }));
}

export const GREEN_RINK = {
  /** Closed: the last point runs on to the first, where a lap starts and ends. */
  lane: lane(),
  /** The ducks' bath. Its rim is a circle. */
  hole: { ...greenPoint(GREEN_WINTER.hole.at), radius: GREEN_WINTER.hole.radius },
  islet: { ...greenPoint(GREEN_PLAN.islet.at), radius: GREEN_PLAN.islet.radius },
  /** The deck, then the jetty. */
  boxes: boxes(),
  boarding: boarding(),
  /** The height tubs skate at. */
  ice: GREEN_PLAN.water.level,
} as const;
