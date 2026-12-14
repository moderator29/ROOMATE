/**
 * The Lantern's own colours, declared once (`docs/design/LEISURE.md` §6).
 *
 * Everything else in the hotel is `PALETTE` and `PROPS`, so the lobby
 * belongs to the same game as the flat. These are the few a hotel and a
 * roof pool need that the flat never did: warm cream stone, the brass of a
 * hotel desk, the dark bronze of a modern window frame, pool water in two
 * depths, a sun-bleached deck, towel stripes, and the hotel's own lantern
 * gold. A test in `apps/client/src/scene/props/leisure.test.ts` fails on
 * any colour that is in none of the three lists.
 *
 * What it is matching (CLAUDE.md §5): `ref-tower-lobby-rooftop-pool.jpg`
 * for the marble lobby, brass trim and the pale paving round a pool;
 * `ref-rooftop-pool-amphitheatre.jpg` for the timber deck, the stepped
 * seats and the planting; `ref-lake-resort-pool.jpg` for the cream
 * parasols, the grey-green loungers and the teal water.
 */
export const LANTERN_COLOURS = {
  /** Cream stone cladding, the ROOMATE architecture's light material. */
  stone: '#e4dccb',
  /** A warmer veined cream for the lobby's lower walls. */
  marble: '#ece4d4',
  /** Brass trim on the desk, the rails and the lift doors. */
  brass: '#c9a45c',
  /** Dark bronze: window frames, the parapet cap, lounger frames. */
  bronze: '#3e3a35',
  /** The lantern gold of the mark and the canopy's underside. */
  lantern: '#f2b544',
  /** Pool water: the deep body and the lighter shallow band and ripples. */
  water: '#2f9fb3',
  waterLight: '#7fd0dc',
  /** The pool's own tiles under the water line. */
  poolTile: '#1f7e92',
  /** Sun-bleached timber for the deck steps and the pergola. */
  deck: '#b98b62',
  /** Lounger cushions: the grey-green of the lake resort reference. */
  cushion: '#9fb3a6',
  /** Towels: white with a hotel-blue stripe. */
  towel: '#f4f1e8',
  towelStripe: '#3f6f9a',
  /** Parasol canvas. */
  canvas: '#efe6d2',
  /** Carpet on the guest floor: a deep warm red, quiet under the lights. */
  carpet: '#8c3b34',
  /** The lobby walls' upper band and the corridor's: a warm plaster. */
  plaster: '#efe9dc',
} as const;

/**
 * The walls of the lobby, the corridor and the room: cream stone to a brass
 * rail, warm plaster above, no grooves — a hotel, not the flat's panelling.
 */
export const LANTERN_WALL_FINISH = {
  lower: LANTERN_COLOURS.marble,
  upper: LANTERN_COLOURS.plaster,
  trim: LANTERN_COLOURS.brass,
  dado: 1.15,
  grooves: false,
} as const;

/** The roof's parapet and the cabins on it: stone, with the bronze cap. */
export const LANTERN_ROOF_FINISH = {
  lower: LANTERN_COLOURS.stone,
  upper: LANTERN_COLOURS.stone,
  trim: LANTERN_COLOURS.bronze,
  dado: 0.9,
  grooves: false,
} as const;

/**
 * The Lantern's street front, in metres against the raccoon's 1.1 m.
 *
 * Under three metres for the reason `MEND_FRONT` gives: the street camera
 * cuts the world off about there, so the canopy and the mark come down to
 * where a phone held sideways looks.
 */
export const LANTERN_FRONT = {
  canopyAt: 2.3,
  canopyReach: 2.6,
  canopyWidth: 8.4,
  canopyThick: 0.22,
  valanceDrop: 0.4,
  postThick: 0.16,
  postInset: 0.35,
  /** The lantern blade at the kerb end of the canopy. */
  bladePost: 2.6,
  bladeAt: 2.0,
  blade: 0.8,
  bladeOut: 2.9,
  /** Planters either side of the door. */
  planterOut: 1.2,
  planterAlong: 3.4,
  planter: 0.9,
  /** Where a raccoon arriving at the front is put down. */
  standAlong: -2.2,
  standOut: 4.6,
  /** The paved forecourt the generator leaves clear of street furniture. */
  clear: { width: 12, depth: 5 },
} as const;
