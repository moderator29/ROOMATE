import { describe, expect, it } from 'vitest';
import { AIRLINER_CABIN, CABIN_ENTRY, CABIN_FORWARD_Z } from '@roomate/content';
import { flightRideAt, flightRideBeats, flightRideSeconds } from '@roomate/sim';
import { CABIN_BACK_Z, wallX } from '../cabinKit.ts';
import { flightLens, flightShot, isAisleSeat } from './flightDirector.ts';

const SEATS = [
  [0, 0],
  [3, 0],
  [11, 4],
  [AIRLINER_CABIN.rows - 1, 5],
] as const;

describe('the flight camera', () => {
  it('always stands inside the cabin or its entry, under the ceiling', () => {
    for (const [row, seat] of SEATS) {
      for (let t = 0; t <= flightRideSeconds(row, seat); t += 0.25) {
        const frame = flightRideAt(t, row, seat);
        const lens = flightLens(flightShot(frame, t, row, seat), frame, row, seat);
        const [x, y, z] = lens.eye;
        expect(Math.abs(x)).toBeLessThan(wallX(y) - 0.1);
        expect(y).toBeGreaterThan(0.5);
        expect(y).toBeLessThan(2.0);
        expect(z).toBeGreaterThan(CABIN_BACK_Z);
        expect(z).toBeLessThan(CABIN_FORWARD_Z + CABIN_ENTRY.lengthM);
      }
    }
  });

  it('shows the belt being done up and the sign coming on', () => {
    const [row, seat] = SEATS[1];
    const b = flightRideBeats(row, seat);
    const at = (t: number): string => flightShot(flightRideAt(t, row, seat), t, row, seat);
    expect(at(b.clicked)).toBe('belt');
    expect(at(b.signOn + 0.3)).toBe('sign');
    expect(at(b.unclicked)).toBe('belt');
    expect(at(1)).toBe('bridge');
  });

  it('frames an aisle seat from beside him in the aisle, with no seat backs between', () => {
    for (const seat of [2, 3]) {
      const row = 6;
      const frame = flightRideAt(flightRideBeats(row, seat).clicked + 4, row, seat);
      const lens = flightLens('seat', frame, row, seat);
      const [x, , z] = lens.eye;
      expect(isAisleSeat(seat)).toBe(true);
      expect(Math.abs(x)).toBeLessThan(AIRLINER_CABIN.aisle / 2);
      expect(z - lens.at[2]).toBeGreaterThan(0);
      expect(z - lens.at[2]).toBeLessThan(AIRLINER_CABIN.pitch);
      expect(Math.sign(x)).toBe(-Math.sign(lens.at[0]));
    }
  });
});
