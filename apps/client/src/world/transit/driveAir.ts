/**
 * What a driven car leaves in the air: exhaust in the cold, spray off a wet
 * road. The arithmetic of it, with no three.js: `DriveAir` draws the points.
 *
 * Puffs live in one fixed pool written round and round, so a long drive
 * makes nothing new and forgets the oldest first.
 */

import { DRIVE_FEEL, type VehicleKind } from '@roomate/content';

const AIR = DRIVE_FEEL.air;

export interface AirPuff {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  /** Seconds since it left; past `life` it is gone. */
  age: number;
  life: number;
  startM: number;
  endM: number;
  opacity: number;
  /** Its own shape, 0 to 1. */
  seed: number;
}

export interface AirSource {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speedMps: number;
  /** How hard it is pulling, 0 to 1. */
  readonly throttle: number;
  readonly engine: boolean;
  /** Breath weather: the exhaust shows. */
  readonly cold: boolean;
  /** How wet the road is, 0 to 1. */
  readonly wet: number;
}

export interface DriveAirState {
  readonly puffs: readonly AirPuff[];
  step(source: AirSource, kind: VehicleKind, seconds: number): void;
}

/** A repeatable scatter in [-1, 1) for the `n`th puff. */
function scatter(n: number, salt: number): number {
  const v = Math.sin(n * 12.9898 + salt * 78.233) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
}

export function createDriveAir(): DriveAirState {
  const puffs: AirPuff[] = Array.from({ length: AIR.pool }, () => ({
    x: 0,
    y: 0,
    z: 0,
    dx: 0,
    dy: 0,
    dz: 0,
    age: 1,
    life: 0,
    startM: 0,
    endM: 0,
    opacity: 0,
    seed: 0,
  }));
  let next = 0;
  let count = 0;
  let exhaustDue = 0;
  let sprayDue = 0;

  /**
   * `ago` is how long before the end of the frame it left. Put down where it
   * would be by now: a slow frame lets go of several at once, and left on
   * one spot they were one white ball.
   */
  const put = (puff: Omit<AirPuff, 'age' | 'seed'>, ago: number): void => {
    const slot = puffs[next];
    next = (next + 1) % puffs.length;
    if (slot === undefined) return;
    Object.assign(slot, puff, { age: ago, seed: scatter(count, 8) * 0.5 + 0.5 });
    slot.x += puff.dx * ago;
    slot.y += puff.dy * ago;
    slot.z += puff.dz * ago;
  };

  return {
    puffs,
    step(source, kind, seconds) {
      for (const puff of puffs) {
        if (puff.age >= puff.life) continue;
        puff.age += seconds;
        /* It slows as it spreads: thrown out, then hanging. */
        const slow = Math.exp(-1.6 * seconds);
        puff.dx *= slow;
        puff.dz *= slow;
        puff.x += puff.dx * seconds;
        puff.y += puff.dy * seconds;
        puff.z += puff.dz * seconds;
      }
      const sin = Math.sin(source.facing);
      const cos = Math.cos(source.facing);
      const pace = Math.abs(source.speedMps);
      const tail = -kind.length / 2;
      const from = (along: number, across: number): { x: number; z: number } => ({
        x: source.x + sin * along + cos * across,
        z: source.z + cos * along - sin * across,
      });
      /* Where the car was `ago` seconds back: what it left then, it left there. */
      const back = (at: { x: number; z: number }, ago: number): { x: number; z: number } => ({
        x: at.x - sin * source.speedMps * ago,
        z: at.z - cos * source.speedMps * ago,
      });

      const e = AIR.exhaust;
      /* A bicycle has nothing to breathe out. */
      if (source.engine && source.cold && kind.id !== 'bicycle') {
        const hz = e.idleHz + (e.runHz - e.idleHz) * source.throttle;
        exhaustDue += hz * seconds;
        while (exhaustDue >= 1) {
          exhaustDue -= 1;
          count += 1;
          const ago = Math.min(exhaustDue / hz, seconds);
          const at = back(from(tail - 0.04, kind.width * e.acrossShare), ago);
          const push = e.driftMps * (1 + source.throttle);
          put(
            {
              ...at,
              y: e.heightM,
              dx: -sin * push + scatter(count, 1) * 0.12,
              dy: e.riseMps * (1 + scatter(count, 2) * 0.3),
              dz: -cos * push + scatter(count, 3) * 0.12,
              life:
                e.lifeS *
                (1 + scatter(count, 4) * 0.2) *
                (1 - 0.6 * Math.min(1, pace / e.thinnedMps)),
              startM: e.startM,
              endM: e.endM,
              opacity:
                e.opacity *
                (e.idleShare + (1 - e.idleShare) * source.throttle) *
                (1 - e.thinned * Math.min(1, pace / e.thinnedMps)),
            },
            ago,
          );
        }
      } else exhaustDue = 0;

      const s = AIR.spray;
      if (source.wet > s.fromWet && pace > s.fromMps) {
        const hz = s.hz * Math.min(1, pace / 12);
        sprayDue += hz * seconds;
        while (sprayDue >= 1) {
          sprayDue -= 1;
          count += 1;
          const side = kind.wheels === 2 ? 0 : (count % 2 === 0 ? 1 : -1) * kind.width * 0.42;
          const ago = Math.min(sprayDue / hz, seconds);
          const at = back(from(-kind.length * kind.axleAlong - kind.wheelRadius, side), ago);
          put(
            {
              ...at,
              y: 0.08,
              dx: sin * pace * 0.35 + scatter(count, 5) * 0.3,
              dy: s.riseMps * (0.7 + 0.3 * scatter(count, 6)),
              dz: cos * pace * 0.35 + scatter(count, 7) * 0.3,
              life: s.lifeS,
              startM: s.startM,
              endM: s.endM,
              opacity: s.opacity * Math.min(1, source.wet),
            },
            ago,
          );
        }
      } else sprayDue = 0;
    },
  };
}
