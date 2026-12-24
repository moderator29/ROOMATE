import { describe, expect, it } from 'vitest';
import { HERO_CAR, HERO_DOORS, HERO_DRIVER_RAISE_M, carHipOverFloor } from '@roomate/content';
import { doorLeaf, seatRest, tripAt, tripBeats, waitSpot, type Passenger } from './ride.ts';

const CREW: readonly Passenger[] = [
  { seat: 'driver', order: 0 },
  { seat: 'front', order: 1 },
  { seat: 'rearLeft', order: 2 },
  { seat: 'rearRight', order: 3 },
];

const HERO_CAR_SEATS = Object.keys(HERO_CAR.seats) as (keyof typeof HERO_CAR.seats)[];

/** Metres from a point to the segment a to b, on the ground. */
function toSegment(
  p: { readonly x: number; readonly z: number },
  a: { readonly x: number; readonly z: number },
  b: { readonly x: number; readonly z: number },
): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p.x - (a.x + dx * k), p.z - (a.z + dz * k));
}

function each(step: number, fn: (t: number) => void): void {
  const end = tripBeats(CREW).end + 1;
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
    const b = tripBeats(CREW);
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
    const b = tripBeats(CREW);
    expect(tripAt(b.start - 0.1, CREW).car.dash).toBe(0);
    expect(tripAt(b.start + 0.4, CREW).car.dash).toBeGreaterThan(1);
    expect(tripAt(b.away, CREW).car.dash).toBe(1);
    expect(tripAt(b.engineOff + 0.1, CREW).car.dash).toBe(0);
  });

  it('pulls up and stops, and goes no further', () => {
    const b = tripBeats(CREW);
    const stopped = tripAt(b.stopped + 0.01, CREW);
    expect(stopped.speedMps).toBe(0);
    expect(tripAt(b.end, CREW).along).toBeCloseTo(stopped.along, 6);
    expect(stopped.along).toBeGreaterThan(50);
  });

  it('walks each rider up to his door, and away again at the end', () => {
    const b = tripBeats(CREW);
    CREW.forEach((p, i) => {
      const r = b.riders[i];
      if (r === undefined) throw new Error('no beats');
      const at = tripAt(r.climb, CREW).passengers[i];
      const wait = waitSpot(p.seat);
      expect(at?.x).toBeCloseTo(wait.x, 6);
      expect(at?.z).toBeCloseTo(wait.z, 6);
      const gone = tripAt(b.end, CREW).passengers[i];
      expect(gone?.rest).toBeNull();
      expect(Math.hypot((gone?.x ?? 0) - wait.x, (gone?.z ?? 0) - wait.z)).toBeGreaterThan(2);
    });
  });

  it('never swings a door through a raccoon on his feet', () => {
    /* His half width at the shoulders and belly, the widest of the cast. */
    const BODY_HALF_M = 0.27;
    const FIVE: readonly Passenger[] = HERO_CAR_SEATS.map((seat, order) => ({ seat, order }));
    for (const crew of [CREW, FIVE]) {
      const end = tripBeats(crew).end + 1;
      for (let t = 0; t <= end; t += 0.02) {
        const f = tripAt(t, crew);
        for (const p of f.passengers) {
          if (p.rest !== null) continue;
          for (const door of HERO_DOORS) {
            const { hinge, edge } = doorLeaf(door, f.car.doors[door]);
            expect(toSegment(p, hinge, edge)).toBeGreaterThan(BODY_HALF_M);
          }
        }
      }
    }
  });

  it('stands every rider on the footwell floor, with his hips on the cushion, the driver on one more', () => {
    for (const p of CREW) {
      const seat = seatRest(p.seat);
      expect(seat.exact).toBe(true);
      const raised = p.seat === 'driver' ? HERO_DRIVER_RAISE_M : 0;
      expect(seat.origin.y).toBeCloseTo(HERO_CAR.floorY * HERO_CAR.fit + raised, 6);
      const row = p.seat === 'driver' || p.seat === 'front' ? 'front' : 'rear';
      const hips = seat.origin.y + carHipOverFloor(row);
      const cushion = HERO_CAR.seats[p.seat].y * HERO_CAR.fit + raised;
      expect(hips - cushion).toBeCloseTo(HERO_CAR.hipOverCushionM, 6);
    }
  });
});
