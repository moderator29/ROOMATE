/**
 * Fairlight Square, object by object.
 *
 * The district engine leaves one block of Market Row unbuilt
 * (`SquareDef` in `packages/world`); this is what stands on it. Every entry
 * is an ordinary `InteriorObjectDef`, in district metres rather than in a
 * room's, because the square is outdoors and the scene draws it with the
 * same merged-prop path the flat uses.
 *
 * The kit is `docs/refs/sheets/batch-2D-park-and-square.png`, which passed
 * review twenty cells out of twenty. The layout is not the sheet's — a
 * sheet is a catalogue, not a plan. It is laid out the way a real square
 * is: a fountain on the axis, seats facing it, the lawn and the planting
 * at the edges, the play corner away from the road, and the venue's own
 * terrace against its front. The player walks in from the east, off the
 * Row, so the gateway, the noticeboard and the bike rack are on that side
 * and the quiet end is the far one.
 *
 * Nothing here carries a letter. The noticeboard at cell 12 came back
 * genuinely blank and it is built blank.
 */

import type { InteriorObjectDef } from '../apartment/types.js';
import { cutToSize } from '../furniture/cutToSize.js';
import { REST } from '../interactions.js';
import { SOCIAL_VENUE, SQUARE_BLOCK } from './places.js';

/** The square's own rectangle, in district metres. */
export interface SquareRect {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/**
 * How high the square's furniture stands.
 *
 * The district's own kit lays a pavement slab over every block, 0.14 m
 * thick, so a bench written at zero sinks into it to the ankles. The scene
 * lifts the whole square by this instead of giving every object an
 * elevation, which keeps the contact shadows and the painted light pools
 * working — both are switched off for anything raised off its floor.
 */
export const SQUARE_SURFACE_Y = 0.14;

/** The place id of the square, and of the venue standing on it. */
export const SQUARE_PLACE = SQUARE_BLOCK;
export const SQUARE_VENUE_PLACE = SOCIAL_VENUE;

/**
 * Where the venue stands, relative to the square's centre, and how big it
 * is. Read by `packages/world` to place the pavilion and by the square's
 * own layout to keep its furniture off the building.
 */
export const SQUARE_PAVILION = {
  offset: { x: -13, z: 0 },
  width: 16,
  depth: 12,
  /**
   * Facing 1: the front looks east, back across the square at whoever has
   * just walked in off the Row. It is also the face the camera sees — at a
   * fixed 45-degree yaw only south-facing and east-facing surfaces are ever
   * on screen, so a venue that faced the other way would show the player
   * nothing but its blank flank.
   */
  facing: 1,
} as const;

interface Piece {
  readonly kind: InteriorObjectDef['kind'];
  /** Offset from the square's centre, in metres. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly rotation?: number;
  readonly solid?: boolean;
}

/**
 * The square's furniture, as offsets from its centre.
 *
 * Laid out against a 44 by 34 block with the venue filling the eastern
 * third of it. The player arrives from the north edge — Number 14 is one
 * street away — so the arch, the noticeboard and the bike rack are there,
 * and the climbing frame is at the far corner from the carriageway.
 */
const PIECES: readonly Piece[] = [
  // --- The axis: the gateway, the fountain, the bandstand ---
  { kind: 'park-arch', x: 6, z: -16.2, width: 4.2, depth: 1.1, height: 3.4 },
  { kind: 'fountain', x: 5, z: 0, width: 3.6, depth: 3.6, height: 1.6, solid: true },
  { kind: 'bandstand', x: 14, z: -8, width: 5.2, depth: 5.2, height: 3.6, solid: true },
  { kind: 'sculpture', x: 14.2, z: -3.6, width: 1.4, depth: 1.4, height: 2.4, solid: true },

  // --- Seats round the fountain, each one facing the water ---
  { kind: 'park-bench', x: 5, z: -4.2, width: 1.7, depth: 0.7, height: 0.85, rotation: 0 },
  { kind: 'park-bench', x: 5, z: 4.2, width: 1.7, depth: 0.7, height: 0.85, rotation: 180 },
  { kind: 'park-bench', x: 9.2, z: 0, width: 1.7, depth: 0.7, height: 0.85, rotation: 270 },
  { kind: 'park-bench', x: 0.8, z: 0, width: 1.7, depth: 0.7, height: 0.85, rotation: 90 },
  { kind: 'park-bin', x: 7.4, z: -4.2, width: 0.52, depth: 0.52, height: 0.95, solid: true },
  { kind: 'park-bin', x: 2.6, z: 4.2, width: 0.52, depth: 0.52, height: 0.95, solid: true },

  // --- The lawn end: tables, planting, the drinking fountain ---
  { kind: 'picnic-table', x: 11.8, z: 13.8, width: 1.9, depth: 1.7, height: 0.8, rotation: 340 },
  { kind: 'picnic-table', x: 15.4, z: 14.8, width: 1.9, depth: 1.7, height: 0.8, rotation: 20 },
  { kind: 'drinking-fountain', x: 11, z: 5.2, width: 0.52, depth: 0.52, height: 1.0, solid: true },
  { kind: 'flowerbed', x: 17.5, z: -2.6, width: 3.2, depth: 1.3, height: 0.55 },
  { kind: 'flowerbed', x: 9.5, z: 10.4, width: 3.2, depth: 1.3, height: 0.55, rotation: 90 },
  { kind: 'flowerbed', x: 1.5, z: -11.2, width: 3.2, depth: 1.3, height: 0.55 },
  { kind: 'park-railing', x: 19.6, z: -5.4, width: 2.6, depth: 0.3, height: 0.95, rotation: 90 },
  { kind: 'park-railing', x: 19.6, z: -2.6, width: 2.6, depth: 0.3, height: 0.95, rotation: 90 },

  /*
   * The play corner. Whoever crosses at the lights cuts from the block's
   * corner to the fountain: that way in stays free of frames and trunks, and
   * so does the side the camera follows from, where only low things stand.
   */
  { kind: 'climbing-frame', x: 17.2, z: 4.6, width: 3.4, depth: 2.6, height: 2.8, rotation: 290 },
  { kind: 'swing-set', x: 20, z: 8.4, width: 3.2, depth: 1.8, height: 2.5, rotation: 90 },

  // --- The north edge, beside the way in off the Row ---
  { kind: 'noticeboard', x: 9, z: -14.6, width: 1.9, depth: 0.22, height: 1.7, solid: true },
  { kind: 'bike-rack', x: 2.4, z: -14.6, width: 1.7, depth: 0.55, height: 0.78, solid: true },

  // --- Trees, at the corners and along the venue’s side ---
  { kind: 'park-tree', x: 20.4, z: -10.6, width: 3.4, depth: 3.4, height: 4.6, solid: true },
  { kind: 'park-tree', x: 20.6, z: 11.8, width: 3.0, depth: 3.0, height: 4.2, solid: true },
  { kind: 'park-tree', x: -0.5, z: -12, width: 3.2, depth: 3.2, height: 4.4, solid: true },
  { kind: 'park-tree', x: -0.5, z: 12.5, width: 3.0, depth: 3.0, height: 4.2, solid: true },
  { kind: 'park-tree', x: 11.5, z: -10.5, width: 2.8, depth: 2.8, height: 4.0, solid: true },

  // --- Lamps, on the paths rather than on the grass ---
  { kind: 'park-lamp', x: 9, z: -8, width: 0.44, depth: 0.44, height: 3.8, solid: true },
  { kind: 'park-lamp', x: 1, z: -8, width: 0.44, depth: 0.44, height: 3.8, solid: true },
  { kind: 'park-lamp', x: 9, z: 8, width: 0.44, depth: 0.44, height: 3.8, solid: true },
  { kind: 'park-lamp', x: 1, z: 8, width: 0.44, depth: 0.44, height: 3.8, solid: true },

  // --- The venue's own pavement: its terrace, in the square's kit ---
  { kind: 'cafe-table', x: -2.6, z: -3.4, width: 0.78, depth: 0.78, height: REST.cutFor.barM },
  { kind: 'cafe-table', x: -2.6, z: 1.2, width: 0.78, depth: 0.78, height: REST.cutFor.barM },
  { kind: 'bar-stool', x: -3.5, z: -3.4, width: 0.36, depth: 0.36, height: REST.cutFor.stoolM },
  { kind: 'bar-stool', x: -1.7, z: 1.2, width: 0.36, depth: 0.36, height: REST.cutFor.stoolM },
  /* The second stool at each table, so two can sit out and talk. */
  { kind: 'bar-stool', x: -1.7, z: -3.4, width: 0.36, depth: 0.36, height: REST.cutFor.stoolM },
  { kind: 'bar-stool', x: -3.5, z: 1.2, width: 0.36, depth: 0.36, height: REST.cutFor.stoolM },
  { kind: 'menu-board', x: -3.1, z: 4.4, width: 0.62, depth: 0.5, height: 1.0, rotation: 250 },
  { kind: 'rope-barrier', x: -3.6, z: -6.2, width: 1.9, depth: 0.3, height: 1.0, rotation: 90 },
  { kind: 'park-bin', x: -3.4, z: 5.6, width: 0.52, depth: 0.52, height: 0.95, solid: true },
];

/**
 * The square's objects, in district metres.
 *
 * Takes the rectangle the generator settled on rather than hard-coding a
 * position, so moving the square's anchor moves its furniture with it.
 */
export function squareObjects(rect: SquareRect): readonly InteriorObjectDef[] {
  const cx = rect.x + rect.width / 2;
  const cz = rect.z + rect.depth / 2;
  const objects = PIECES.map((piece, index): InteriorObjectDef => ({
    id: `square-${piece.kind}-${index}`,
    kind: piece.kind,
    room: SQUARE_PLACE,
    x: cx + piece.x,
    z: cz + piece.z,
    width: piece.width,
    depth: piece.depth,
    height: piece.height,
    rotation: piece.rotation ?? 0,
    solid: piece.solid ?? false,
  }));
  /* The terrace's tables are stood round on high stools, so they stay a bar's height. */
  return cutToSize(objects, ['cafe-table']);
}

/**
 * The paving: what the square is, under everything standing on it.
 *
 * Four lawn panels and a round apron under the fountain, laid as flat
 * patches in colours the game already owns. The block under them is already
 * paved by the district's own kit, so this is the pattern on it rather than
 * the surface itself.
 */
export const SQUARE_GROUND = {
  /** The round apron the fountain and its benches stand on. */
  apron: { x: 5, z: 0, radius: 7.4 },
  /** Grass panels, as offsets from the centre with their own sizes. */
  lawns: [
    { x: 15.5, z: 7.5, width: 13, depth: 13 },
    { x: 15.5, z: -7.5, width: 13, depth: 11 },
    { x: 1.5, z: -9.5, width: 9, depth: 7 },
    { x: 1.5, z: 9.5, width: 9, depth: 7 },
  ],
  /** The path across the square, north to south and east to west. */
  paths: [
    { x: 5, z: 0, width: 3.4, depth: 32 },
    { x: 8, z: 0, width: 24, depth: 3.4 },
  ],
} as const;

/** The setts laid into the square's paving: edging, cross bands and the apron's rings. */
export const SQUARE_PAVING = {
  /** The edging band's width either side of a path, metres. */
  edge: 0.36,
  /** A cross band every so many metres along a path. */
  every: 3.2,
  /** Rings of setts round the apron, as shares of its radius. */
  rings: [1, 0.78],
} as const;
