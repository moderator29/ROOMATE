/** The driver's eyes in the cabin as it is drawn: over the dash, under the roof, the road in the glass. */

import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  DRIVER_DIALS,
  DRIVER_EYE,
  HERO_CAR,
  STAND_IN_MODEL,
  VEHICLE_KINDS,
} from '@roomate/content';
import { buildCabin, DIALS_MOUNT, joined } from './cabin.ts';
import { loadBody } from '../../../scene/clips/posedBody.testkit.ts';
import { seatRest } from './ride.ts';
import { needleTurn, revsAt } from './cluster.ts';

const [ex, ey, ez] = DRIVER_EYE.at;

/** Degrees below level at which the line of sight straight ahead first clears the cabin's front. */
function dashLine(): number {
  const parts = buildCabin();
  let steepest = -90;
  for (const slot of parts.keys()) {
    const position = joined(parts, slot)?.getAttribute('position');
    if (position === undefined) continue;
    for (let i = 0; i < position.count; i += 1) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      if (Math.abs(x - ex) > 0.17 || z < 0.45 || y > ey) continue;
      steepest = Math.max(steepest, (Math.atan2(y - ey, z - ez) * 180) / Math.PI);
    }
  }
  return -steepest;
}

describe('from the seat', () => {
  it('he sees over the dash to the road a car length ahead', () => {
    expect(dashLine()).toBeGreaterThan(11);
  });

  it('keeps the horizon near the middle of an upright phone and the dash in its bottom third', () => {
    const { fov, down } = DRIVER_EYE.tall;
    const share = (below: number): number =>
      0.5 + Math.tan(((below - down) * Math.PI) / 180) / Math.tan((fov * Math.PI) / 360) / 2;
    expect(share(0)).toBeGreaterThan(0.45);
    expect(share(0)).toBeLessThan(0.6);
    expect(share(dashLine())).toBeLessThan(0.68);
    /* The dials are under the road and over the thumbs. */
    const [, y, z] = DIALS_MOUNT.at;
    const dials = share((Math.atan2(ey - y, z - ez) * 180) / Math.PI);
    expect(dials).toBeGreaterThan(share(dashLine()));
    expect(dials).toBeLessThan(0.86);
  });
});

describe('sat behind the wheel, seen from outside', () => {
  /** The headliner over his head, metres (`cabin.ts`), and the window sill beside him. */
  const ROOF = 1.49 * HERO_CAR.fit;
  const SILL = 1.06 * HERO_CAR.fit;

  it.each(CHARACTERS.map((c) => [c.id, c.model ?? STAND_IN_MODEL] as const))(
    '%s has his head in the window and his ears under the roof',
    async (_, url) => {
      const body = (await loadBody(url)).sit(seatRest('driver'), 'drive', 0.5);
      const top = Math.max(...body.points.map((p) => p.y));
      expect(top).toBeLessThan(ROOF);
      expect(top).toBeGreaterThan(SILL);
    },
    60_000,
  );
});

describe('the dials', () => {
  it('sweep from the bottom left round to the bottom right', () => {
    expect(Math.cos(needleTurn(0))).toBeLessThan(0);
    expect(Math.sin(needleTurn(0))).toBeLessThan(0);
    expect(Math.sin(needleTurn(0.5))).toBeCloseTo(1);
    expect(Math.cos(needleTurn(1))).toBeGreaterThan(0);
  });

  it('hold every car on the forecourt, and the revs stay on their dial', () => {
    const roofed = VEHICLE_KINDS.filter((kind) => kind.wheels > 2);
    expect(Math.max(...roofed.map((kind) => kind.topSpeedKph))).toBeLessThan(DRIVER_DIALS.kphMost);
    for (let kph = 0; kph <= DRIVER_DIALS.kphMost; kph += 1) {
      expect(revsAt(kph / 3.6)).toBeGreaterThan(0);
      expect(revsAt(kph / 3.6)).toBeLessThan(1);
    }
  });
});
