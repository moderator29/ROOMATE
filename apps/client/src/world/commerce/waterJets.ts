/**
 * The plaza's jets as water: each throws a run of drops straight up that
 * slow, spread and fall back on the slab, and a wave of height runs down the
 * grid. Every drop's place is worked out from the time alone, so nothing is
 * kept between frames and two phones see the same water.
 */

export interface JetCell {
  readonly x: number;
  readonly z: number;
  /** Where the wave is when it gets here, radians. */
  readonly phase: number;
  /** How high it throws beside the highest, 0 to 1. */
  readonly share: number;
}

export interface Drop {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Across it, metres; and how much longer than wide it is. */
  readonly size: number;
  readonly stretch: number;
}

export const WATER_JETS = {
  /** Drops in the air over one jet at a time. */
  dropsEach: 26,
  /** The top of the highest jet at the wave's foot and at its crest, metres: chest high, under his chin. */
  low: 0.6,
  high: 0.82,
  gravity: 9.8,
  waveHz: 0.22,
  /** How far a drop has wandered from its nozzle by the time it lands, metres. */
  spread: 0.17,
  drop: { min: 0.009, max: 0.024 },
} as const;

const J = WATER_JETS;

/** A steady 0..1 for a drop: the same drop wanders the same way. */
function wander(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** How high this jet throws at time `t`, metres. */
export function jetTop(cell: JetCell, t: number): number {
  const wave = 0.5 + 0.5 * Math.sin(t * J.waveHz * Math.PI * 2 - cell.phase);
  return (J.low + (J.high - J.low) * wave) * cell.share;
}

/** Drop `i` of a jet at time `t`. */
export function dropAt(cell: JetCell, i: number, t: number): Drop {
  const top = jetTop(cell, t);
  const speed = Math.sqrt(2 * J.gravity * top);
  const life = (2 * speed) / J.gravity;
  const age = (((t / life + i / J.dropsEach) % 1) + 1) % 1;
  const s = age * life;
  const seed = i + cell.x * 31 + cell.z * 17;
  const bearing = wander(seed) * Math.PI * 2;
  /* A drop keeps to the column on the way up and leaves it on the way down. */
  const out = J.spread * age * age * (0.4 + 0.6 * wander(seed + 5));
  const vy = speed - J.gravity * s;
  return {
    x: cell.x + Math.cos(bearing) * out,
    y: Math.max(0.01, speed * s - (J.gravity * s * s) / 2),
    z: cell.z + Math.sin(bearing) * out,
    size: J.drop.min + (J.drop.max - J.drop.min) * wander(seed + 11),
    stretch: 1 + Math.min(2.4, Math.abs(vy) * 0.75),
  };
}
