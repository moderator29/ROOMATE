/**
 * The glass threshold: a glass wall that is a door, and the terrace or
 * balcony beyond it (W-03 in `docs/IDEAS.md`).
 *
 * Every high-end interior reference opens a glass wall onto a terrace or a
 * garden. A threshold replaces a stretch of an interior's wall line with
 * panes of glass, some of which stand open, and continues the floor outside
 * at the interior's own level, out to a rail.
 *
 * Shaped to sit beside `InteriorObjectDef`: an id, a wall line in the
 * interior's own metres, a height, and options for the glass and the edge.
 * Lane 7 owns the interior kit and Lane 26 the homes; how they adopt this is
 * in `docs/design/recs/W-03.md`.
 */

import type { RecsClimateBand } from './slots.js';
import type { RecsSurfaceId } from './surfaces.js';

/** Sliding panes stack behind their neighbour. French leaves swing out. */
export type ThresholdStyle = 'sliding' | 'french';

/** What stands at the outer edge of the terrace. */
export type ThresholdEdge = 'glass-rail' | 'steel-rail' | 'planter' | 'open';

export interface ThresholdTerraceDef {
  /** Metres from the glass to the outer edge. */
  readonly depth: number;
  readonly surface: RecsSurfaceId;
  readonly edge: ThresholdEdge;
  /** Height of the rail or the planter at the edge, metres. */
  readonly edgeHeight: number;
  /** Planter slots along the two side edges, filled by this climate band; null for none. */
  readonly planters: RecsClimateBand | null;
}

export interface ThresholdDef {
  readonly id: string;
  /**
   * The stretch of wall the glass replaces, in the interior's own metres.
   * Along one axis only: interiors are built on right angles.
   */
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  /** Which side of the line is outside: +1 is to the left of from→to, -1 to the right. */
  readonly outside: 1 | -1;
  /** Clear height of the glass, metres. */
  readonly height: number;
  readonly style: ThresholdStyle;
  /** How many panes the width is divided into. */
  readonly panes: number;
  /** Which panes stand open, counted from `from`. A closed pane blocks. */
  readonly open: readonly number[];
  /** The floor outside, or null when the glass opens straight onto the ground. */
  readonly terrace: ThresholdTerraceDef | null;
}

/** Sizes shared by every threshold. */
export const THRESHOLD = {
  /** How thick a pane's collider is, metres. */
  glassThickness: 0.1,
  /** Frame section, metres. */
  frame: 0.07,
  /** The narrowest opening a raccoon walks through, metres. */
  minOpening: 0.8,
  /** Rail thickness for colliders, metres. */
  railThickness: 0.1,
  /** Rails are at least this high. */
  minRailHeight: 1,
} as const;

/** Makes a threshold from a wall line with sensible glass: panes of about 1.1 m, the middle ones open. */
export function thresholdOnWall(
  id: string,
  from: readonly [number, number],
  to: readonly [number, number],
  outside: 1 | -1,
  options: Partial<Pick<ThresholdDef, 'height' | 'style' | 'open' | 'terrace' | 'panes'>> = {},
): ThresholdDef {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const style = options.style ?? 'sliding';
  const panes = options.panes ?? (style === 'french' ? 2 : Math.max(2, Math.round(length / 1.1)));
  const middle = Math.floor((panes - 1) / 2);
  return {
    id,
    from,
    to,
    outside,
    height: options.height ?? 2.4,
    style,
    panes,
    open: options.open ?? (style === 'french' ? [0, 1] : [middle]),
    terrace:
      options.terrace === undefined
        ? {
            depth: 2.4,
            surface: 'deck',
            edge: 'glass-rail',
            edgeHeight: 1.1,
            planters: 'temperate',
          }
        : options.terrace,
  };
}

/**
 * The working example: a living room's south wall opened onto a balcony.
 * The room is 7 m by 5 m, its origin at the corner; the glass runs along
 * z = 5 from x = 1 to x = 6, and the balcony carries on to z = 7.6.
 */
export const EXAMPLE_THRESHOLD: ThresholdDef = thresholdOnWall('living-glass', [1, 5], [6, 5], -1, {
  style: 'sliding',
  panes: 4,
  open: [1, 2],
  terrace: {
    depth: 2.6,
    surface: 'deck',
    edge: 'glass-rail',
    edgeHeight: 1.1,
    planters: 'temperate',
  },
});

/** The room the example stands in: width, depth, and where the sofa is. */
export const EXAMPLE_THRESHOLD_ROOM = {
  width: 7,
  depth: 5,
  wallHeight: 2.7,
  sofa: { x: 3.5, z: 1.4 },
} as const;
