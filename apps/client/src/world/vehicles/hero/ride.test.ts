import { describe, expect, it } from 'vitest';
import { HERO_CAR, carHipOverFloor } from '@roomate/content';
import { seatRest, tripAt, tripBeats, waitSpot, type Passenger } from './ride.ts';

const CREW: readonly Passenger[] = [
  { seat: 'driver', order: 0 },
  { seat: 'front', order: 1 },
  { seat: 'rearLeft', order: 2 },
  { seat: 'rearRight', order: 3 },
];

function each(step: number, fn: (t: number) => void): void {
  const end = tripBeats(CREW.length).end + 1;
  for (let t = 0; t <= end; t += step) fn(t);
}

describe('the car trip', () => {
  it('never moves with a door open, a rider out of his seat, or a belt undone', () => {
    each(0.05, (t) => {
      const f = tripAt(t, CREW);
      if (f.speedMps > 0) {
        expect(Object.values(f.car.doors).every((d) => d === 0)).toBe(true);
        for (const p of f.passengers) {
          expect(p.rest).not.toBeNull();
          expect(p.belted).toBe(true);
        }
        expect(f.engine).toBe(true);
      }
    });
  });

  it('opens each door before its rider climbs in and shuts it before the belts', () => {
    const b = tripBeats(CREW.length);
    CREW.forEach((p, i) => {
      const r = b.riders[i];
      if (r === undefined) throw new Error('no beats');
      const door = HERO_CAR.seats[p.seat].door;
      expect(tripAt(r.climb, CREW).car.doors[door]).toBeGreaterThan(0.5);
      expect(tripAt(r.belt, CREW).car.doors[door]).toBe(0);
      expect(tripAt(r.out + 0.5, CREW).car.doors[door]).toBeGreaterThan(0.5);
    });
    expect(tripAt(b.end, CREW).car.doors).toEqual({ fl: 0, fr: 0, rl: 0, rr: 0 });
  });

  it('lights the dash with the engine, and only then', () => {
    const b = tripBeats(CREW.length);
    expect(tripAt(b.start - 0.1, CREW).car.dash).toBe(0);
    expect(tripAt(b.start + 0.4, CREW).car.dash).toBeGreaterThan(1);
    expect(tripAt(b.away, CREW).car.dash).toBe(1);
    expect(tripAt(b.engineOff + 0.1, CREW).car.dash).toBe(0);
  });

  it('pulls up and stops, and goes no further', () => {
    const b = tripBeats(CREW.length);
    const stopped = tripAt(b.stopped + 0.01, CREW);
    expect(stopped.speedMps).toBe(0);
    expect(tripAt(b.end, CREW).along).toBeCloseTo(stopped.along, 6);
    expect(stopped.along).toBeGreaterThan(50);
  });

  it('walks each rider up to his door, and away again at the end', () => {
    const b = tripBeats(CREW.length);
    CREW.forEach((p, i) => {
      const r = b.riders[i];
      if (r === undefined) throw new Error('no beats');
      const at = tripAt(r.atDoor + 0.01, CREW).passengers[i];
      const wait = waitSpot(p.seat);
      expect(at?.x).toBeCloseTo(wait.x, 6);
      expect(at?.z).toBeCloseTo(wait.z, 6);
      const gone = tripAt(b.end, CREW).passengers[i];
      expect(gone?.rest).toBeNull();
      expect(Math.hypot((gone?.x ?? 0) - wait.x, (gone?.z ?? 0) - wait.z)).toBeGreaterThan(2);
    });
  });

  it('stands every rider on the footwell floor, with his hips on the cushion', () => {
    for (const p of CREW) {
      const seat = seatRest(p.seat);
      expect(seat.exact).toBe(true);
      expect(seat.origin.y).toBeCloseTo(HERO_CAR.floorY * HERO_CAR.fit, 6);
      const row = p.seat === 'driver' || p.seat === 'front' ? 'front' : 'rear';
      const hips = seat.origin.y + carHipOverFloor(row);
      const cushion = HERO_CAR.seats[p.seat].y * HERO_CAR.fit;
      expect(hips - cushion).toBeCloseTo(HERO_CAR.hipOverCushionM, 6);
    }
  });
});
