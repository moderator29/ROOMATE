import { describe, expect, it } from 'vitest';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { parkedOf, roadAt } from './driveNav.ts';

describe('the drive, as a map reads it', () => {
  it('names the street the car is on, and nothing off the road', () => {
    const street = MARKET_ROW_LAYOUT.streets.find((s) => s.axis === 'x');
    if (street === undefined) throw new Error('no street');
    const at = { x: street.from.x + 12, z: street.from.z + 1 };
    expect(roadAt(MARKET_ROW_LAYOUT, at.x, at.z, Math.PI / 2)).toMatchObject({
      streetId: street.id,
      alongM: 12,
    });
    expect(roadAt(MARKET_ROW_LAYOUT, 9_999, 9_999, 0)).toBeNull();
  });

  it('keeps to the street the car runs along while it crosses a junction', () => {
    const across = MARKET_ROW_LAYOUT.streets.find((s) => s.axis === 'x');
    const down = MARKET_ROW_LAYOUT.streets.find(
      (s) =>
        s.axis === 'z' &&
        across !== undefined &&
        s.from.x > Math.min(across.from.x, across.to.x) &&
        s.from.x < Math.max(across.from.x, across.to.x),
    );
    if (across === undefined || down === undefined) throw new Error('no junction');
    const [x, z] = [down.from.x, across.from.z];
    expect(roadAt(MARKET_ROW_LAYOUT, x, z, Math.PI / 2)?.streetId).toBe(across.id);
    expect(roadAt(MARKET_ROW_LAYOUT, x, z, 0.2)?.streetId).toBe(down.id);
  });

  it('marks every vehicle standing somewhere, and not the one being driven', () => {
    const car = {
      kindId: 'hatchback',
      colour: '#fff',
      label: 'Hatchback',
      x: 1,
      z: 2,
      facing: 0.5,
    } as const;
    const kerb = [
      { ...car, vehicleId: 'a' },
      { ...car, vehicleId: 'b' },
    ];
    expect(parkedOf(kerb, 'a').map((p) => p.vehicleId)).toEqual(['b']);
    expect(parkedOf(kerb, null)[0]).toMatchObject({ x: 1, z: 2, heading: 0.5 });
  });
});
