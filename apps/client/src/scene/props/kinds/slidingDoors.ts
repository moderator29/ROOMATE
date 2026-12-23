/**
 * The street doors that move aside or up: what stands still, and what moves.
 *
 * He walks out through the same door he saw coming in, so each hangs the way
 * its place's entrance picture has it (`DoorHang`): glass leaves, Keyturn's one
 * tall pane, the Short Lease's barrier, Tern House's bronze, the plaza's low
 * glass gates. `SlidingDoors` moves the leaves; the prop is the frame.
 */

import {
  AIRPORT_COLOURS,
  STREET_DOORS,
  type DoorHang,
  type InteriorObjectDef,
} from '@roomate/content';
import { box, cone, cylinder, round, type Part, type Vec3 } from '../shapes.tsx';

const C = AIRPORT_COLOURS;
const BRONZE = '#8a6138';
const DARK = '#2b2f33';
const PLATE_GREEN = '#2c5a41';
const OAK = '#b98f5f';
const YELLOW = '#e0a02a';
const WHITE = '#f4f1ea';
const CORAL = '#d9553a';

const HANGS = new Map(STREET_DOORS.map(({ objectId, hangs }) => [objectId, hangs]));
export const hangOf = (id: string): DoorHang => HANGS.get(id) ?? 'glass';

function post(at: Vec3, height: number, radius: number, colour: string): Part {
  return cylinder(colour, [at[0], at[1] + height / 2, at[2]], [radius, radius, height], {
    surface: 'gloss',
  });
}

/** Tern House's fins, either side of its doors. */
const FINS = [0.16, 0.42, 0.68] as const;

/** What stands still: the posts, the head over them, and what belongs beside them. */
export function slidingDoor(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const hang = hangOf(o.id);
  const gloss = { surface: 'gloss' as const };
  if (hang === 'low')
    return [-1, 1].map((end) =>
      round(C.steel, [(end * w) / 2, h * 0.55, 0], [0.16, h * 1.1, 0.26], gloss),
    );
  if (hang === 'barrier')
    return [
      round(YELLOW, [-w / 2 - 0.12, 0.5, 0], [0.3, 1, 0.3]),
      box(DARK, [-w / 2 - 0.12, 1.02, 0], [0.32, 0.05, 0.32]),
      cylinder(WHITE, [-w / 2 - 0.12, 1.1, 0], [0.06, 0.06, 0.12], { surface: 'glow' }),
      post([w / 2 + 0.05, 0, 0], 0.86, 0.035, DARK),
      box(YELLOW, [0, h + 0.09, 0.02], [w + 0.4, 0.18, 0.14]),
    ];
  if (hang === 'gate')
    return [-1, 1].flatMap((end) => [
      round(OAK, [end * (w / 2 + 0.11), 0.72, 0], [0.2, 1.44, 0.2]),
      cone(OAK, [end * (w / 2 + 0.11), 1.5, 0], [0.15, 0.14], { turn: [0, Math.PI / 4, 0] }),
      /* A length of the same rails either side, to the verge. */
      ...[0.3, 0.65, 1].map((y) => box(OAK, [end * (w / 2 + 0.95), y, 0], [1.5, 0.1, 0.05])),
      box(OAK, [end * (w / 2 + 1.7), 0.6, 0], [0.13, 1.2, 0.13]),
    ]);
  const frame = hang === 'bronze' ? BRONZE : hang === 'pane' ? DARK : C.steel;
  return [
    post([-w / 2, 0, 0], h, 0.05, frame),
    post([w / 2, 0, 0], h, 0.05, frame),
    box(frame, [0, h + 0.1, 0], [w + 0.2, 0.2, 0.2], gloss),
    ...(hang === 'glass' ? [box(C.steelDark, [0, h + 0.28, 0.06], [w, 0.12, 0.2])] : []),
    ...(hang === 'pane'
      ? [box(WHITE, [0, h + 0.225, -0.02], [w + 0.2, 0.03, 0.16], { surface: 'glow' })]
      : []),
    ...(hang === 'bronze'
      ? FINS.flatMap((out) =>
          [-1, 1].map((end) =>
            box(BRONZE, [end * (w / 2 + out), (h + 0.3) / 2, -0.06], [0.05, h + 0.3, 0.24], gloss),
          ),
        )
      : []),
  ];
}

/** One thing that moves: where it stands shut, and where it goes. */
export interface DoorLeaf {
  readonly parts: readonly Part[];
  readonly at: Vec3;
  /** Metres along the wall, wide open. */
  readonly slides: number;
  /** Or radians up about its own post. */
  readonly lifts: number;
  /** Or radians round it. */
  readonly swings: number;
}

/** The two run on tracks this far apart, and this much of each still shows when it is wide open, metres. */
const TRACKS_M = 0.06;
const SHOWS_M = 0.3;

export function leavesOf(o: InteriorObjectDef): readonly DoorLeaf[] {
  const { width: w, height: h } = o;
  const hang = hangOf(o.id);
  if (hang === 'barrier')
    return [{ parts: arm(w), at: [-w / 2 - 0.12, 0.88, -0.2], slides: 0, lifts: 1.42, swings: 0 }];
  if (hang === 'gate')
    return [{ parts: fiveBars(w, h), at: [-w / 2, 0, 0], slides: 0, lifts: 0, swings: 1.45 }];
  if (hang === 'pane')
    return [
      { parts: pane(w, h, hang, 1), at: [0, 0, 0], slides: w - SHOWS_M, lifts: 0, swings: 0 },
    ];
  return ([-1, 1] as const).map((end) => ({
    parts: pane(w / 2, h, hang, end === 1 ? -1 : 1),
    at: [(end * w) / 4, 0, (end * TRACKS_M) / 2],
    slides: end * (w / 2 - SHOWS_M),
    lifts: 0,
    swings: 0,
  }));
}

/** How long the bar is that he would pull, metres. */
const BAR_M: Partial<Record<DoorHang, number>> = { glass: 0.55, pane: 1.3, bronze: 0.9 };

/** A pane in its edge about its own middle, with a bar to pull at the end that meets the other. */
function pane(w: number, h: number, hang: DoorHang, meets: 1 | -1): Part[] {
  const [edge, thick] = [hang === 'pane' ? 0.035 : 0.06, 0.045];
  const tall = h - 0.03;
  const gloss = { surface: 'gloss' as const };
  const metal = hang === 'pane' || hang === 'bronze' ? DARK : C.steelDark;
  const upright = (x: number): Part => box(metal, [x, tall / 2, 0], [edge, tall, thick], gloss);
  const rail = (y: number, high: number): Part =>
    box(metal, [0, y, 0], [w - 2 * edge, high, thick], gloss);
  const foot = hang === 'glass' ? 0.12 : 0.06;
  const bar = BAR_M[hang] ?? 0;
  return [
    upright(-w / 2 + edge / 2),
    upright(w / 2 - edge / 2),
    rail(0.01 + foot / 2, foot),
    rail(tall - edge / 2, edge),
    box(C.glass, [0, tall / 2, 0], [w - 2 * edge, tall - foot - edge, 0.02], { surface: 'glass' }),
    ...(hang === 'glass' ? [box(C.signYellow, [0, 1.02, 0], [w - 2 * edge, 0.03, 0.026])] : []),
    ...(bar === 0
      ? []
      : [-1, 1].map((face) =>
          post(
            [meets * (w / 2 - 0.15), 1.05 - bar / 2, face * 0.05],
            bar,
            0.016,
            hang === 'bronze' ? BRONZE : C.steel,
          ),
        )),
  ];
}

/** A barrier's arm lying across the way from its own post, in bands. */
function arm(w: number): Part[] {
  const bands = 7;
  const long = w + 0.2;
  return Array.from({ length: bands }, (_, k) =>
    box(k % 2 === 0 ? WHITE : CORAL, [((k + 0.5) * long) / bands, 0, 0], [long / bands, 0.1, 0.05]),
  );
}

/** A five-bar gate from its hinge: the heads, the bars, a brace, and the lane's name along the top. */
function fiveBars(w: number, h: number): Part[] {
  const from = 0.12;
  const long = w - 0.08;
  const bars = [0.14, 0.34, 0.56, 0.8, h - 0.09];
  const rise = bars[3] ?? 0.8;
  const slope = Math.atan2(rise - 0.14, long - 0.3);
  return [
    ...[0.06, long].map((x) => box(OAK, [x, h / 2 + 0.04, 0], [0.1, h, 0.07])),
    ...bars.map((y) => box(OAK, [long / 2, y, 0], [long, 0.09, 0.04])),
    box(
      OAK,
      [long / 2 + from / 2, (rise + 0.14) / 2, 0.035],
      [(long - 0.3) / Math.cos(slope), 0.08, 0.03],
      {
        turn: [0, 0, slope],
      },
    ),
    box(PLATE_GREEN, [long / 2, h - 0.02, 0], [1.7, 0.3, 0.07]),
    box(WHITE, [long / 2, h - 0.02, 0], [1.62, 0.22, 0.08]),
  ];
}
