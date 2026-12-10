/**
 * The fifteen activity marks, as geometry.
 *
 * `packages/content/src/floorMarks.ts` has held the contract since the
 * reference pass — which mark belongs to which activity, how wide, what
 * colour, how strongly it sits on the floor and how much of the middle must
 * be left alone — and nothing ever drew one. This is the drawing, built from
 * the same flat `decal` parts the rest of the flat is built from, in the
 * order and the forms the activity-floor-mark sheet sets out.
 *
 * Three rules, all from the camera, and the first two are the sheet review's:
 *
 * - **The centre stays clear.** A raccoon is standing on it. The review
 *   singled out the cleaning spiral, the mess blotch and the game lattice
 *   because the sheet fills their middles; all three are opened out here, or
 *   they read as a puddle under his feet rather than a mark around them.
 * - **No obvious up.** `CAMERA.yaw` is fixed at 45 degrees and a mark cannot
 *   be turned to face the lens, so every one of these is built around a
 *   centre.
 * - **Not one new colour.** Every mark takes its colour from its own entry
 *   in `FLOOR_MARKS`, which draws from `PALETTE` and `PROPS`, so the whole
 *   set adds no draw call that the flat was not already paying for a colour
 *   at. A mark is one merged mesh per colour and opacity, and it is a decal,
 *   so it casts nothing into the shadow map.
 *
 * Nothing in here is a letter, a digit or a font: the marks are shapes.
 */

import { floorMark, type FloorMarkId } from '@roomate/content';
import { decal, disc, type Part } from '../props/shapes.tsx';

/** How far off the floor a mark floats. Over the contact shadows at 0.011. */
const LIFT = 0.015;

/** A hair of extra lift for the second layer of a mark that overlaps itself. */
const LAYER = 0.0008;

const TAU = Math.PI * 2;

interface Ink {
  readonly colour: string;
  readonly opacity: number;
}

/** One small flat tile, turned to lie along the ring it belongs to. */
function tile(
  ink: Ink,
  angle: number,
  radius: number,
  size: readonly [number, number],
  layer = 0,
): Part {
  return decal(
    ink.colour,
    [Math.cos(angle) * radius, LIFT + layer * LAYER, Math.sin(angle) * radius],
    size,
    { surface: 'soft', opacity: ink.opacity, turn: [0, -angle, 0] },
  );
}

/** One small flat blob. */
function blob(ink: Ink, angle: number, radius: number, size: number, layer = 0): Part {
  return disc(
    ink.colour,
    [Math.cos(angle) * radius, LIFT + layer * LAYER, Math.sin(angle) * radius],
    size,
    { surface: 'soft', opacity: ink.opacity },
  );
}

/** `count` things spaced evenly around a turn, starting at `from` radians. */
function around(count: number, make: (angle: number, index: number) => Part, from = 0): Part[] {
  return Array.from({ length: count }, (_unused, index) =>
    make(from + (index / count) * TAU, index),
  );
}

/** A ring of dashes: the shape most of these are made of. */
function dashedRing(
  ink: Ink,
  radius: number,
  count: number,
  length: number,
  width: number,
  from = 0,
  layer = 0,
): Part[] {
  return around(count, (angle) => tile(ink, angle, radius, [width, length], layer), from);
}

/** A run of dashes along part of a turn: an arc rather than a ring. */
function dashedArc(
  ink: Ink,
  radius: number,
  count: number,
  spanRadians: number,
  from: number,
  size: readonly [number, number],
  layer = 0,
): Part[] {
  return Array.from({ length: count }, (_unused, index) =>
    tile(ink, from + (index / Math.max(1, count - 1)) * spanRadians, radius, size, layer),
  );
}

/**
 * The fifteen builders, in the sheet's own order, so a cell and a function
 * can be checked against one another by index.
 */
const SHAPES: Readonly<Record<FloorMarkId, (ink: Ink, r: number, clear: number) => Part[]>> = {
  /** 1. Eight petals around an open middle. */
  dancing: (ink, r, clear) =>
    around(8, (angle) =>
      disc(
        ink.colour,
        [
          Math.cos(angle) * ((clear + r) / 2),
          LIFT,
          Math.sin(angle) * ((clear + r) / 2),
        ],
        (r - clear) * 0.42,
        { surface: 'soft', opacity: ink.opacity, scale: [0.72, 1, 1.25] },
      ),
    ),

  /** 2. Two dashed rings, the inner one turned off the outer. */
  music: (ink, r, clear) => [
    ...dashedRing(ink, r * 0.9, 14, r * 0.24, r * 0.09),
    ...dashedRing(ink, Math.max(clear, r * 0.58), 10, r * 0.2, r * 0.08, TAU / 20),
  ],

  /** 3. Six puffs of steam: three blobs each, in a ring. */
  cooking: (ink, r, clear) =>
    around(6, (angle) => blob(ink, angle, (clear + r) / 2, (r - clear) * 0.3))
      .concat(
        around(6, (angle) =>
          blob(ink, angle + 0.16, (clear + r) / 2 + r * 0.13, (r - clear) * 0.22, 1),
        ),
      )
      .concat(
        around(6, (angle) =>
          blob(ink, angle - 0.16, (clear + r) / 2 - r * 0.1, (r - clear) * 0.2, 2),
        ),
      ),

  /**
   * 4. The spiral, opened out. The sheet fills its middle; the review says
   * that reads as a puddle under a raccoon, so it starts at the clear radius
   * and winds outwards instead of starting at a point.
   */
  cleaning: (ink, r, clear) =>
    Array.from({ length: 26 }, (_unused, index) => {
      const along = index / 25;
      const angle = along * TAU * 1.6;
      const radius = clear + (r - clear) * along;
      return tile(ink, angle, radius, [r * 0.085, r * 0.3]);
    }),

  /**
   * 5. The blotch, opened out for the same reason: a ring of overlapping
   * splats rather than one filled puddle.
   */
  mess: (ink, r, clear) => [
    ...around(7, (angle, index) =>
      blob(ink, angle, (clear + r) / 2 + (index % 2 === 0 ? r * 0.08 : -r * 0.06), (r - clear) * 0.4),
    ),
    ...around(5, (angle) => blob(ink, angle + 0.4, r * 0.86, (r - clear) * 0.2, 1)),
  ],

  /** 6. Two rings, overlapping: a conversation is two people. */
  talking: (ink, r, clear) => {
    /*
     * The sheet draws two rings crossing in the middle. They cannot cross
     * here: the middle is where the raccoon stands. So the pair is pushed
     * out until the inner edge of each ring sits on the clear radius, which
     * leaves two rings flanking him — still two, still a conversation.
     */
    const radius = ((r - clear) / 2) * 0.95;
    const offset = clear + radius;
    const ring = (shift: number, layer: number): Part[] =>
      around(13, (angle) =>
        decal(
          ink.colour,
          [
            shift + Math.cos(angle) * radius,
            LIFT + layer * LAYER,
            Math.sin(angle) * radius,
          ],
          [r * 0.07, r * 0.26],
          { surface: 'soft', opacity: ink.opacity, turn: [0, -angle, 0] },
        ),
      );
    return [...ring(-offset, 0), ...ring(offset, 1)];
  },

  /** 7. A jagged ring: the shout container's spikes, laid flat. */
  argument: (ink, r, clear) =>
    around(14, (angle, index) =>
      tile(
        ink,
        angle,
        index % 2 === 0 ? r * 0.95 : Math.max(clear, r * 0.62),
        [r * 0.1, index % 2 === 0 ? r * 0.3 : r * 0.22],
      ),
    ),

  /** 8. Three nested arcs, like a closed eye: sleep. */
  sleeping: (ink, r, clear) => [
    ...dashedArc(ink, r * 0.95, 9, Math.PI * 0.8, Math.PI * 0.1, [r * 0.08, r * 0.26]),
    ...dashedArc(ink, r * 0.74, 7, Math.PI * 0.72, Math.PI * 0.14, [r * 0.08, r * 0.24], 1),
    ...dashedArc(
      ink,
      Math.max(clear, r * 0.53),
      5,
      Math.PI * 0.64,
      Math.PI * 0.18,
      [r * 0.08, r * 0.2],
      2,
    ),
  ],

  /** 9. Twelve short bars pointing out of an open middle. */
  working: (ink, r, clear) =>
    around(12, (angle) => tile(ink, angle, (clear + r * 1.2) / 2, [r * 0.1, (r - clear) * 0.55])),

  /** 10. Four thick quadrant arcs, with gaps between them. */
  eating: (ink, r, clear) =>
    [0, 1, 2, 3].flatMap((quadrant) =>
      dashedArc(
        ink,
        (clear + r) / 2 + (r - clear) * 0.12,
        4,
        Math.PI * 0.34,
        quadrant * (TAU / 4) - Math.PI * 0.17,
        [(r - clear) * 0.62, r * 0.2],
      ),
    ),

  /**
   * 11. The lattice, opened out. Eight tiles on the diagonals with the
   * middle tile of the sheet's nine left out, because that is where he
   * stands.
   */
  gaming: (ink, r, clear) => {
    const step = (r - clear) * 0.55 + clear * 0.5;
    const tiles: Part[] = [];
    for (const x of [-1, 0, 1]) {
      for (const z of [-1, 0, 1]) {
        if (x === 0 && z === 0) continue;
        tiles.push(
          decal(ink.colour, [x * step, LIFT, z * step], [r * 0.34, r * 0.34], {
            surface: 'soft',
            opacity: ink.opacity,
            turn: [0, Math.PI / 4, 0],
          }),
        );
      }
    }
    return tiles;
  },

  /** 12. The sunburst: a wide ring of tapered rays. The stage mark. */
  performing: (ink, r, clear) => [
    ...around(18, (angle) => tile(ink, angle, (clear + r * 1.15) / 2, [r * 0.07, (r - clear) * 0.6])),
    ...around(18, (angle) => tile(ink, angle + TAU / 36, r * 0.93, [r * 0.05, r * 0.2], 1), 0),
  ],

  /** 13. Confetti: three sizes of blob and a ring of tiles, scattered. */
  celebrating: (ink, r, clear) => [
    ...around(5, (angle) => blob(ink, angle, (clear + r) / 2, r * 0.11)),
    ...around(5, (angle) => tile(ink, angle + 0.6, r * 0.82, [r * 0.16, r * 0.16], 1)),
    ...around(4, (angle) => blob(ink, angle + 1.1, r * 0.66, r * 0.08, 2)),
  ],

  /** 14. Three quiet concentric rings: somebody standing about. */
  waiting: (ink, r, clear) => [
    ...dashedRing(ink, r * 0.95, 22, r * 0.14, r * 0.05),
    ...dashedRing(ink, r * 0.78, 18, r * 0.13, r * 0.05, TAU / 36, 1),
    ...dashedRing(ink, Math.max(clear, r * 0.6), 14, r * 0.12, r * 0.05, TAU / 28, 2),
  ],

  /** 15. One long dashed circle, drawn thin: sulking. */
  sulking: (ink, r) => dashedRing(ink, r * 0.9, 10, r * 0.34, r * 0.07),
};

/**
 * The parts of one mark, centred on the raccoon's feet.
 *
 * Everything comes out of the mark's own entry in the content table: the
 * width, the colour, the opacity and how much of the middle to leave alone.
 */
export function floorMarkParts(id: FloorMarkId): readonly Part[] {
  const def = floorMark(id);
  const radius = def.widthMetres / 2;
  return SHAPES[id]({ colour: def.colour, opacity: def.opacity }, radius, radius * def.clearCentre);
}
