/**
 * Kerbs that are not for parking (MKT-050, MKT-051).
 *
 * A car stood across the Loop's stop marking on Market Row. These hold the
 * street to it: no parked car on a bus stop or a crossing, and the delivery
 * van in its loading bay and nowhere else.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '@roomate/content';
import { generateDistrict } from './generate.js';
import { districtCrossings } from './kit.js';
import { kerbSpots } from './kerb.js';
import type { DistrictDef, DressingRecord, KerbZone } from './types.js';

/** Half a parked car's length, the longest the street parks (a van is 5 m). */
const HALF_CAR = 2.6;

const LAYOUT = generateDistrict(MARKET_ROW);
const ZONES: readonly KerbZone[] = MARKET_ROW.kerbZones;
const PARKED = LAYOUT.dressing.filter((record) => record.kind === 'car');

/** Along the kerb, from the record's own heading: a car stands along it. */
function alongX(record: DressingRecord): boolean {
  return Math.abs(Math.sin(record.rotationY)) > 0.5;
}

function inZone(record: { x: number; z: number }, zone: KerbZone, kerbAlongX: boolean): boolean {
  const along = Math.abs(kerbAlongX ? record.x - zone.x : record.z - zone.z);
  const across = Math.abs(kerbAlongX ? record.z - zone.z : record.x - zone.x);
  return across < 4 && along < zone.length / 2 + HALF_CAR;
}

describe('kerbs kept clear', () => {
  it('has a zone at every Loop stop and a loading bay', () => {
    expect(ZONES.filter((zone) => zone.use === 'stop').length).toBe(7);
    expect(ZONES.filter((zone) => zone.use === 'loading').length).toBe(1);
  });

  it('parks no car on a bus stop', () => {
    for (const zone of ZONES.filter((entry) => entry.use === 'stop')) {
      const onIt = PARKED.filter((record) => inZone(record, zone, alongX(record)));
      expect(
        onIt.map((record) => record.id),
        zone.id,
      ).toEqual([]);
    }
  });

  it('parks no car on a crossing', () => {
    for (const crossing of districtCrossings(LAYOUT)) {
      const onIt = PARKED.filter((record) => {
        const sameAxis = alongX(record) === (crossing.axis === 'x');
        if (!sameAxis) return false;
        const along = Math.abs(
          crossing.axis === 'x' ? record.x - crossing.x : record.z - crossing.z,
        );
        const across = Math.abs(
          crossing.axis === 'x' ? record.z - crossing.z : record.x - crossing.x,
        );
        return across < crossing.span / 2 && along < crossing.depth / 2 + HALF_CAR;
      });
      expect(
        onIt.map((record) => record.id),
        crossing.id,
      ).toEqual([]);
    }
  });

  it('keeps the player’s own row outside Number 14 off every bus stop', () => {
    const spots = kerbSpots(LAYOUT, 'number-14', 3);
    expect(spots).toHaveLength(3);
    for (const zone of ZONES.filter((entry) => entry.use === 'stop')) {
      for (const spot of spots) {
        expect(inZone(spot, zone, Math.abs(Math.sin(spot.facing)) > 0.5), zone.id).toBe(false);
      }
    }
  });

  it('stands the delivery van in its loading bay, and only there', () => {
    const bay = ZONES.find((zone) => zone.use === 'loading');
    const vans = PARKED.filter((record) => record.bay === 'loading');
    expect(vans).toHaveLength(1);
    const van = vans[0];
    if (bay === undefined || van === undefined) throw new Error('no bay');
    expect(inZone(van, bay, alongX(van))).toBe(true);
    const others = PARKED.filter((record) => record !== van);
    expect(others.filter((record) => inZone(record, bay, alongX(record)))).toEqual([]);
  });

  it('clears any zone it is given, wherever it is', () => {
    const plain: DistrictDef = { ...MARKET_ROW, kerbZones: [] };
    const before = generateDistrict(plain).dressing.filter((record) => record.kind === 'car');
    const victim = before[Math.floor(before.length / 2)];
    if (victim === undefined) throw new Error('no parked car');
    const zone: KerbZone = { id: 'test', use: 'stop', x: victim.x, z: victim.z, length: 6 };
    const after = generateDistrict({ ...plain, kerbZones: [zone] }).dressing;
    expect(after.some((record) => record.id === victim.id)).toBe(false);
    expect(after.filter((record) => record.kind === 'car').length).toBeLessThan(before.length);
  });
});
