/**
 * The mall's numbers: storey heights, the escalator and lift standards, the
 * glass and the doors. Product and engineering decisions, so they live here
 * and the rules in `packages/sim/src/mall/` read them.
 * Sources: `docs/design/MALL.md` §2 and the BUILD-FLOW storey ruling.
 */

export const MALL_STOREY = {
  /**
   * Floor to floor on every mall level. Malls run 5 to 6 m (Lane 9's study,
   * `docs/research/library/mall-interior.md`); the 4.5 m BUILD-FLOW figure is the
   * floor of a street shop. `docs/DECISIONS.md`, 14 December, Lane 20.
   */
  height: 5.5,
  /** Structural slab, finish included. */
  slab: 0.45,
  /** The skylight's ridge above the roof slab. */
  skylightRise: 2.6,
  /** A glass balustrade's height above the finished floor. */
  balustrade: 1.1,
} as const;

/* The escalator standard is the shared vertical kit's (Lane 10), one for every building. */
export { ESCALATOR } from '../building/vertical.js';

export const MALL_LIFT = {
  /** Car inside, along and across. */
  carWidth: 1.6,
  carDepth: 1.4,
  carHeight: 2.4,
  /** The glass shaft around the car, outside. */
  shaftWidth: 2.2,
  shaftDepth: 2.0,
  /** Rated speed, metres a second. */
  speed: 1.0,
  /** Acceleration and braking, metres a second squared. */
  acceleration: 0.7,
  /** Seconds the doors take to open or to close. */
  doorSeconds: 1.6,
  /** Seconds the doors stay open once they are. */
  dwellSeconds: 3,
  /** Width of the centre-opening door pair. */
  doorWidth: 1.0,
} as const;

/**
 * The mall lift as the shared lift machine reads it (`liftSpec` in
 * `packages/sim/src/lift`): the same car as every tower's, slower and gentler.
 */
export const MALL_LIFT_TUNING = {
  speed: MALL_LIFT.speed,
  accel: MALL_LIFT.acceleration,
  doorTime: MALL_LIFT.doorSeconds,
  dwell: MALL_LIFT.dwellSeconds,
  chimeLead: 0.7,
} as const;

export const MALL_DOORS = {
  /** Automatic doors open when someone is this close, in metres. */
  senseRadius: 2.5,
  /** Seconds to open or close a sliding leaf. */
  slideSeconds: 0.9,
} as const;
