import { describe, expect, it } from 'vitest';
import { DRIVE_FEEL, vehicleKind } from '@roomate/content';
import { createDriveAir, type AirPuff, type AirSource } from './driveAir.ts';

const CAR = vehicleKind('hatchback');
const IDLING: AirSource = {
  x: 0,
  z: 0,
  facing: 0,
  speedMps: 0,
  throttle: 0,
  engine: true,
  cold: true,
  wet: 0,
};

function after(source: AirSource, seconds: number, kind = CAR): readonly AirPuff[] {
  const air = createDriveAir();
  for (let t = 0; t < seconds; t += 1 / 30) air.step(source, kind, 1 / 30);
  return air.puffs.filter((puff) => puff.age < puff.life);
}

describe('what a car leaves in the air', () => {
  it('breathes out behind itself in the cold, and rises', () => {
    const puffs = after(IDLING, 2);
    expect(puffs.length).toBeGreaterThan(3);
    for (const puff of puffs) {
      expect(puff.z).toBeLessThan(-CAR.length / 2);
      expect(puff.y).toBeGreaterThanOrEqual(DRIVE_FEEL.air.exhaust.heightM);
    }
  });

  it('shows nothing on a warm dry day, with the engine off, or from a bicycle', () => {
    expect(after({ ...IDLING, cold: false }, 2)).toHaveLength(0);
    expect(after({ ...IDLING, engine: false }, 2)).toHaveLength(0);
    expect(after(IDLING, 2, vehicleKind('bicycle'))).toHaveLength(0);
  });

  it('throws spray off a wet road at pace, and none at a crawl', () => {
    const wet = { ...IDLING, engine: false, wet: 0.8 };
    expect(after({ ...wet, speedMps: 10 }, 1).length).toBeGreaterThan(3);
    expect(after({ ...wet, speedMps: 1 }, 1)).toHaveLength(0);
  });

  it('never holds more than its pool, however long the drive', () => {
    expect(after({ ...IDLING, speedMps: 14, throttle: 1, wet: 1 }, 30).length).toBeLessThanOrEqual(
      DRIVE_FEEL.air.pool,
    );
  });

  it('trails behind on a slow frame, and never piles up on one spot', () => {
    const air = createDriveAir();
    air.step({ ...IDLING, speedMps: 8 }, CAR, 0.6);
    const puffs = air.puffs.filter((puff) => puff.age < puff.life);
    expect(puffs.length).toBeGreaterThan(3);
    const at = puffs.map((puff) => puff.z).sort((a, b) => a - b);
    for (let i = 1; i < at.length; i += 1)
      expect((at[i] ?? 0) - (at[i - 1] ?? 0)).toBeGreaterThan(0.1);
  });
});
