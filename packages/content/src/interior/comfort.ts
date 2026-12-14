/**
 * How warm a room is, and what a fan or the air conditioning does about it.
 *
 * `docs/LANES.md`, night reorganisation: fans, AC and the comfort logic move
 * to the interior kit. The rule is small on purpose and nobody is told it:
 * a room is warm in the afternoon and close at night; a turning fan takes
 * some of that away, the air conditioning takes most of it; a raccoon in a
 * hot room tires faster and frays a little. "It should be sim but no one
 * should notice it at all": the player sees a fan turning and a raccoon
 * that seems fine, and only feels the difference.
 */

import type { ObjectKind } from '../apartment/types.js';

export const COMFORT = {
  /**
   * How hot the inside of a building gets through the day, 0 to 1, at each
   * hour from midnight. Warmest mid-afternoon, coolest just before dawn.
   */
  heatByHour: [
    0.18, 0.15, 0.12, 0.1, 0.08, 0.08, 0.12, 0.2, 0.3, 0.4, 0.5, 0.58, 0.64, 0.7, 0.74, 0.76, 0.72,
    0.66, 0.56, 0.46, 0.38, 0.32, 0.26, 0.22,
  ],
  /** A room whose light reads warm sits this much warmer; a cool one, less. */
  warmRoom: 0.06,
  coolRoom: -0.06,
  /** How much heat each appliance takes away while it is on. */
  cooling: {
    'ceiling-fan': 0.28,
    'desk-fan': 0.16,
    'air-con': 0.6,
  } satisfies Partial<Record<ObjectKind, number>>,
  /** Above this a room is stuffy; above `hot`, it is hot. */
  stuffy: 0.45,
  hot: 0.65,
  /**
   * What a stuffy and a hot room do to the needs it touches, as decay
   * multipliers. Nothing for a comfortable room: comfort is the baseline,
   * never a bonus to chase.
   */
  drain: {
    stuffy: { energy: 1.12, sanity: 1.05 },
    hot: { energy: 1.3, sanity: 1.15 },
  },
} as const;

export type Comfort = 'comfortable' | 'stuffy' | 'hot';
