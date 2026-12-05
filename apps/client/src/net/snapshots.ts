/**
 * Smoothing the other raccoons.
 *
 * The server sends one snapshot per tick, ten a second. Drawing those straight
 * would read as a stop-motion film, so every remote raccoon is drawn a fixed
 * delay in the past and interpolated between the two snapshots either side of
 * that render time. A late patch then still arrives before it is needed, and
 * nobody ever teleports.
 *
 * Pure and clock-free: the caller passes the time in, so this is testable.
 */

export interface Snapshot {
  /** Client clock reading when the snapshot arrived, in ms. */
  readonly t: number;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
}

export type Sample = Omit<Snapshot, 't'>;

/** Shortest way round the circle, so a raccoon never spins the long way. */
export function lerpAngle(a: number, b: number, k: number): number {
  const tau = Math.PI * 2;
  const delta = ((((b - a) % tau) + tau + Math.PI) % tau) - Math.PI;
  return a + delta * k;
}

function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

/** How many snapshots to hold: a second and a half at the server tick rate. */
const CAPACITY = 16;

export class SnapshotBuffer {
  readonly #items: Snapshot[] = [];

  push(snapshot: Snapshot): void {
    const last = this.#items[this.#items.length - 1];
    // A patch that carries nothing new still arrives; keep the newest time.
    if (last && snapshot.t <= last.t) return;
    this.#items.push(snapshot);
    while (this.#items.length > CAPACITY) this.#items.shift();
  }

  get length(): number {
    return this.#items.length;
  }

  /** The newest snapshot, or undefined before the first one lands. */
  latest(): Snapshot | undefined {
    return this.#items[this.#items.length - 1];
  }

  /**
   * Where the raccoon should be drawn at `renderTime` (already delayed by the
   * caller). Before the buffer has two snapshots it returns the one it has.
   */
  sampleAt(renderTime: number): Sample | undefined {
    const items = this.#items;
    if (items.length === 0) return undefined;

    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return undefined;
    if (renderTime <= first.t) return strip(first);
    if (renderTime >= last.t) return strip(last);

    for (let i = items.length - 1; i > 0; i -= 1) {
      const b = items[i];
      const a = items[i - 1];
      if (!a || !b) continue;
      if (renderTime >= a.t && renderTime <= b.t) {
        const span = b.t - a.t;
        const k = span <= 0 ? 1 : (renderTime - a.t) / span;
        return {
          x: lerp(a.x, b.x, k),
          z: lerp(a.z, b.z, k),
          facing: lerpAngle(a.facing, b.facing, k),
          speed: lerp(a.speed, b.speed, k),
        };
      }
    }
    return strip(last);
  }
}

function strip(snapshot: Snapshot): Sample {
  return { x: snapshot.x, z: snapshot.z, facing: snapshot.facing, speed: snapshot.speed };
}
