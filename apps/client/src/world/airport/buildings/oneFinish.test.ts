/** Drawn in one go, and still the same surfaces. */
import { describe, expect, it } from 'vitest';
import { Color } from 'three';
import { VEHICLE_KINDS } from '../apron/groundService.ts';
import { buildVehicle } from '../apron/vehicleGeometry.ts';
import { PLAIN, inOneFinish, isPlain } from './oneFinish.ts';
import { Structure } from './structure.ts';

describe('plain surfaces drawn in one go', () => {
  it('keeps every triangle, and each with the colour and finish it had', () => {
    const s = new Structure();
    s.box('steel', [0, 1, 0], [1, 1, 1]).box('lit', [4, 1, 0], [1, 1, 1]);
    const parts = s.build();
    const counts = [...parts.values()].map((g) => g.getAttribute('position').count);
    const whole = inOneFinish(
      [...parts].flatMap(([slot, g]) => (isPlain(slot) ? [[slot, g] as const] : [])),
    );
    if (whole === null) throw new Error('nothing drawn');
    const [position, colour, finish] = [
      whole.getAttribute('position'),
      whole.getAttribute('color'),
      whole.getAttribute('finish'),
    ];
    expect(position.count).toBe(counts.reduce((sum, n) => sum + n, 0));
    for (let i = 0; i < position.count; i += 1) {
      const is = position.getX(i) > 2 ? PLAIN.lit : PLAIN.steel;
      const { r } = new Color(is.colour);
      expect(colour.getX(i)).toBeCloseTo(r, 5);
      expect(finish.getX(i)).toBeCloseTo(is.metal, 5);
      expect(finish.getY(i)).toBeCloseTo(is.rough, 5);
      expect(finish.getZ(i)).toBeCloseTo('glows' in is ? is.glows : 0, 5);
    }
  });

  it.each(VEHICLE_KINDS)(
    'leaves no more than one surface of a %s to be drawn by itself',
    (kind) => {
      const apart = [...buildVehicle(kind).keys()].filter((slot) => !isPlain(slot));
      expect(apart.length).toBeLessThan(2);
    },
  );
});
