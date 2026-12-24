/**
 * Interaction points, declared once per kind of furniture (W-07).
 *
 * Until now a seat was written by hand on each placed object (`restAt` on the
 * sofa in Flat 3B, on each bench in the Mend). The new homes, terraces,
 * resorts and the mall hold hundreds of seats, so the kind says where its
 * points are, in its own frame, and placing the piece places the points.
 * `packages/sim/src/interact/points.ts` turns these into places in a room.
 *
 * The frame: `u` runs across the piece's width and `v` along its depth, each
 * from -1 to 1 of the half-extent, with `du` and `dv` metres added after.
 * The front of a piece is +v, the way its `rotation` faces. `facing` is in
 * degrees relative to that, so 0 looks out of the front.
 */

import type { ObjectKind } from '../apartment/types.js';
import type { ClipSlot } from '../clips/slots.js';
import { REST } from '../interactions.js';

/** What a raccoon does at a point. */
export type PointUse = 'seat' | 'lie' | 'lean' | 'cook' | 'wash' | 'watch' | 'swim-entry';

/**
 * Pieces the new homes, roofs and pools need that `ObjectKind` does not name.
 * Lane 7's `ObjectKind` is the one list of kinds, so these are not kinds:
 * they are the points proposed for each piece, ready for the day its kind is
 * added there. See `PROPOSED_POINTS` below.
 */
export type ProposedPiece =
  | 'daybed'
  | 'hammock'
  | 'seat-step'
  | 'dining-bench'
  | 'fire-pit-seat'
  | 'kitchen-island'
  | 'balcony-rail'
  | 'pool-steps'
  | 'pool-ladder'
  | 'pool-edge'
  | 'hot-tub';

export interface KindPointDef {
  readonly use: PointUse;
  readonly u: number;
  readonly v: number;
  readonly du?: number;
  readonly dv?: number;
  /**
   * Height of the surface sat or lain on, in metres above the piece's own
   * base. Standing points leave it out: they are on the floor.
   */
  readonly surfaceY?: number;
  /**
   * A share of the piece's height (a stool's top). With `surfaceY` too, that
   * is added on: a bed's duvet sits a fixed amount over its scaled mattress.
   */
  readonly surfaceOfHeight?: number;
  readonly facing: number;
  /**
   * Repeat the point across the width: one per `pitch` metres of the width
   * left inside `inset` at each end, then moved along by `du`. `u` is
   * ignored when this is set.
   */
  readonly row?: { readonly pitch: number; readonly inset: number };
  /** The pose asked for. `clips/manifest.ts` says what plays. */
  readonly clip: ClipSlot;
}

/** How far in front of a piece a raccoon stands to use it, in metres. */
export const POINT_TUNING = {
  /** From the edge of the piece to the middle of the body standing at it. */
  standOff: 0.45,
  /** The floor spot a raccoon walks to before sitting or lying down. */
  approachOff: 0.4,
  /** The furthest a free point may be and still be offered. */
  offerReach: 1.6,
  /** Two bodies need at least this between seats. */
  minSeatSpacing: 0.5,
} as const;

const SEAT_Y = 0.49;
const SOFT_SEAT_Y = 0.46;
/** The park bench's slats are lower than an indoor bench's pad. */
const PARK_BENCH_Y = 0.4;
/** A picnic table's benches come down with its top. */
const PICNIC_BENCH = { surfaceOfHeight: 0.56 } as const;
const MATTRESS_Y = 0.56;
const BED_MATTRESS_SHARE = 0.55;
const BED_DUVET_OVER = 0.23;

const seat = (surfaceY: number, extra: Partial<KindPointDef> = {}): KindPointDef => ({
  use: 'seat',
  u: 0,
  v: 0,
  surfaceY,
  facing: 0,
  clip: 'sit',
  ...extra,
});

const seatRow = (surfaceY: number, pitch: number, inset: number, clip: ClipSlot = 'sit') =>
  seat(surfaceY, { row: { pitch, inset }, clip });

/** Lying with the head at the back of the piece, feet towards the front. */
const lieAlong = (surfaceY: number, headIn: number, clip: ClipSlot = 'lie'): KindPointDef => ({
  use: 'lie',
  u: 0,
  v: -1,
  dv: headIn,
  surfaceY,
  facing: 0,
  clip,
});

/** Standing in front of the piece, facing it. */
const standAt = (use: PointUse, clip: ClipSlot, u = 0): KindPointDef => ({
  use,
  u,
  v: 1,
  dv: POINT_TUNING.standOff,
  facing: 180,
  clip,
});

/** How far up the sofa's own height the top of its cushion is drawn. */
const SOFA_CUSHION_SHARE = 0.545;

export const KIND_POINTS: Readonly<Partial<Record<ObjectKind, readonly KindPointDef[]>>> = {
  /* Seats. Heights are the surfaces the props draw, measured, not guessed. */
  chair: [seat(SEAT_Y)],
  'park-chair': [seat(SEAT_Y)],
  'office-chair': [seat(SEAT_Y, { dv: 0.02 })],
  wheelchair: [seat(0.5)],
  stool: [seat(0, { surfaceOfHeight: 1, clip: 'sit-stool' })],
  'bar-stool': [seat(0, { surfaceOfHeight: 1, clip: 'sit-stool' })],
  'exam-stool': [seat(0, { surfaceOfHeight: 1, clip: 'sit-stool' })],
  armchair: [seat(SOFT_SEAT_Y, { dv: 0.05 })],
  'egg-chair': [seat(SOFT_SEAT_Y, { dv: 0.05 })],
  beanbag: [seat(0, { surfaceOfHeight: 0.84 })],
  ottoman: [seat(0, { surfaceOfHeight: 1, clip: 'sit-stool' })],
  pouf: [seat(0, { surfaceOfHeight: 1, clip: 'sit-stool' })],
  toilet: [seat(REST.seat.cut.cushionM, { dv: 0.05 })],
  sofa: [
    /*
     * Two cushions on the flat's sofa: 2.2 m wide, and a sitter keeps clear of its arms and the pillows by them. The
     * model is fitted to the piece's height, so its cushion is a share of it.
     */
    seat(0, { surfaceOfHeight: SOFA_CUSHION_SHARE, dv: 0.08, row: { pitch: 0.96, inset: 0.16 } }),
    /* A nap runs along it, head on one arm. */
    {
      use: 'lie',
      u: 1,
      du: -0.25,
      v: 0,
      /* Off the back cushions, which leaves his tail room beside him. */
      dv: 0.12,
      surfaceOfHeight: SOFA_CUSHION_SHARE,
      facing: 270,
      clip: 'lie',
    },
  ],
  /* Both are drawn to the piece's own height, so their seats are too: on a low wall bench he hung in the air. */
  banquette: [seat(0.125, { surfaceOfHeight: 0.46, row: { pitch: 0.62, inset: 0.1 } })],
  'waiting-bench': [seat(0.04, { surfaceOfHeight: 0.52, row: { pitch: 0.62, inset: 0 } })],
  'park-bench': [seatRow(PARK_BENCH_Y, 0.72, 0.08)],
  /* The airport's rows: `GATE_SEAT_PITCH` and `GATE_SEAT_Y` in `flight/terminal.ts`. */
  'gate-seats': [seatRow(0.46, 0.6, 0)],
  'picnic-table': [
    seat(0, { ...PICNIC_BENCH, v: 1, dv: -0.15, facing: 180, row: { pitch: 0.62, inset: 0.1 } }),
    seat(0, { ...PICNIC_BENCH, v: -1, dv: 0.15, facing: 0, row: { pitch: 0.62, inset: 0.1 } }),
  ],
  'swing-set': [seat(0, { surfaceOfHeight: 0.13, row: { pitch: 1.1, inset: 0.3 } })],
  /*
   * A terrace's deck-steps: three tiers rising away from the front, a row on
   * each, staggered so nobody sits straight behind somebody.
   */
  'deck-steps': [
    seat(0, {
      v: -1,
      dv: 0.65,
      surfaceOfHeight: 1 / 3,
      facing: 180,
      row: { pitch: 1.75, inset: 0.3 },
      clip: 'sit-step',
    }),
    seat(0, {
      v: 0,
      dv: -0.05,
      surfaceOfHeight: 2 / 3,
      facing: 180,
      du: 0.2,
      row: { pitch: 2.2, inset: 0.5 },
      clip: 'sit-step',
    }),
    seat(0, {
      v: 1,
      dv: -0.75,
      surfaceOfHeight: 1,
      facing: 180,
      du: 0.1,
      row: { pitch: 2.6, inset: 1.2 },
      clip: 'sit-step',
    }),
  ],
  /* Beds and loungers. */
  /* The duvet's top on the bed prop: the mattress at 0.55 of the height, 0.23 under it. */
  bed: [{ ...lieAlong(BED_DUVET_OVER, 0.38), surfaceOfHeight: BED_MATTRESS_SHARE }],
  /*
   * A guest sits up on the middle of the cushion until the lie-down is
   * fixed (`leisure/overnight.ts`), and lies along it after.
   */
  lounger: [seat(0.3), lieAlong(0.36, 0.35, 'lie-lounger')],
  'hospital-bed': [lieAlong(MATTRESS_Y, 0.3)],
  /* The couch runs along its width. A patient sits on the near edge to be seen. */
  'exam-bed': [
    { use: 'lie', u: -1, du: 0.3, v: 0, surfaceOfHeight: 1, facing: 90, clip: 'lie' },
    seat(0, { u: -0.42, v: 1, dv: -0.25, surfaceOfHeight: 1 }),
  ],
  /* Leaning. A rail is leant on from its inner side, looking out over it. */
  rail: [{ use: 'lean', u: 0, v: 1, dv: 0.3, facing: 180, clip: 'lean-rail' }],
  'park-railing': [{ use: 'lean', u: 0, v: 1, dv: 0.3, facing: 180, clip: 'lean-rail' }],
  'bar-counter': [
    {
      use: 'lean',
      u: 0,
      v: 1,
      dv: 0.35,
      facing: 180,
      row: { pitch: 0.9, inset: 0.2 },
      clip: 'lean-rail',
    },
  ],

  /* Cooking and washing. */
  cooker: [standAt('cook', 'cook')],
  sink: [standAt('wash', 'wash')],
  basin: [standAt('wash', 'wash')],
  shower: [standAt('wash', 'wash')],
  washer: [standAt('wash', 'wash')],

  /* Watching: from in front, a little further back than arm's reach. */
  tv: [{ use: 'watch', u: 0, v: 1, dv: 1.6, facing: 180, clip: 'watch' }],
  'projector-screen': [{ use: 'watch', u: 0, v: 1, dv: 2.4, facing: 180, clip: 'watch' }],
  fireplace: [{ use: 'watch', u: 0, v: 1, dv: 1.2, facing: 180, clip: 'watch' }],
};

/**
 * The points proposed for pieces that are not kinds yet. Not read by the
 * game: `pointsOfKind` only knows `ObjectKind`. When Lane 7 adds a kind, its
 * line moves from here into `KIND_POINTS`.
 */
export const PROPOSED_POINTS: Readonly<Record<ProposedPiece, readonly KindPointDef[]>> = {
  'dining-bench': [seatRow(SEAT_Y, 0.6, 0.05)],
  'fire-pit-seat': [seatRow(SEAT_Y, 0.7, 0.05)],
  /* A terrace's seat-steps: a row of seats on the tread, feet on the one below. */
  'seat-step': [
    seat(0, { surfaceOfHeight: 1, row: { pitch: 0.75, inset: 0.2 }, clip: 'sit-step' }),
  ],
  'hot-tub': [
    seat(0.35, { v: -1, dv: 0.3, facing: 0, row: { pitch: 0.8, inset: 0.3 } }),
    seat(0.35, { v: 1, dv: -0.3, facing: 180, row: { pitch: 0.8, inset: 0.3 } }),
  ],

  daybed: [lieAlong(0.45, 0.4, 'lie-lounger'), seat(0.45, { v: 1, dv: -0.25 })],
  hammock: [lieAlong(0.6, 0.45, 'lie-lounger')],

  'balcony-rail': [
    {
      use: 'lean',
      u: 0,
      v: 1,
      dv: 0.3,
      facing: 180,
      row: { pitch: 0.9, inset: 0.15 },
      clip: 'lean-rail',
    },
  ],
  'kitchen-island': [
    standAt('cook', 'cook'),
    /* Stools tuck under the far side, facing the cook. */
    {
      use: 'seat',
      u: 0,
      v: -1,
      dv: -0.3,
      surfaceY: 0.68,
      facing: 0,
      row: { pitch: 0.65, inset: 0.15 },
      clip: 'sit-stool',
    },
  ],
  /* Ways into the water. The raccoon walks to the point and the swim begins. */
  'pool-steps': [{ use: 'swim-entry', u: 0, v: 1, dv: 0.3, facing: 180, clip: 'swim' }],
  'pool-ladder': [{ use: 'swim-entry', u: 0, v: 1, dv: 0.3, facing: 180, clip: 'swim' }],
  'pool-edge': [
    {
      use: 'swim-entry',
      u: 0,
      v: 1,
      dv: 0.3,
      facing: 180,
      row: { pitch: 1.5, inset: 0.3 },
      clip: 'swim',
    },
  ],
};

/**
 * Every kind that is, by what it is, something to sit on. Kept apart from
 * the table above on purpose: the test reads this list and fails when a
 * seat has no seat point, which is the mistake the table alone cannot see.
 */
export const KINDS_WITH_A_SEAT: readonly ObjectKind[] = [
  'chair',
  'office-chair',
  'stool',
  'sofa',
  'toilet',
  'park-bench',
  'picnic-table',
  'swing-set',
  'bar-stool',
  'banquette',
  'armchair',
  'beanbag',
  'egg-chair',
  'ottoman',
  'pouf',
  'park-chair',
  'waiting-bench',
  'gate-seats',
  'wheelchair',
  'exam-stool',
  'exam-bed',
  'lounger',
  'deck-steps',
];

export function pointsOfKind(kind: ObjectKind): readonly KindPointDef[] {
  return KIND_POINTS[kind] ?? [];
}

/** The positions across the width a point is repeated at, in metres from centre. */
export function acrossFor(def: KindPointDef, width: number): readonly number[] {
  if (def.row === undefined) return [(def.u * width) / 2 + (def.du ?? 0)];
  const usable = Math.max(0, width - def.row.inset * 2);
  const count = Math.max(1, Math.round(usable / def.row.pitch));
  const pitch = usable / count;
  return Array.from({ length: count }, (_, i) => -usable / 2 + pitch * (i + 0.5) + (def.du ?? 0));
}
