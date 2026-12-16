import { describe, expect, it } from 'vitest';
import {
  AIRLINER_CABIN,
  CABIN_ENTRY,
  CABIN_FORWARD_Z,
  FLIGHT_RIDE,
  flightSeatPlaces,
} from '@roomate/content';
import {
  flightRideAt,
  flightRideBeats,
  flightRideSeconds,
  type FlightRideBeats,
} from './flightRide.js';

const STEP = 0.05;
/** A window seat near the front, an aisle seat at the back, a middle seat. */
const SEATS = [
  [3, 0],
  [AIRLINER_CABIN.rows - 1, 3],
  [11, 4],
] as const;

function frames(row: number, seat: number): ReturnType<typeof flightRideAt>[] {
  const out: ReturnType<typeof flightRideAt>[] = [];
  for (let t = 0; t <= flightRideSeconds(row, seat) + 0.5; t += STEP)
    out.push(flightRideAt(t, row, seat));
  return out;
}

const SEATED_POSES = new Set(['seated', 'belt', 'unbelt']);

describe('the flight ride', () => {
  it('runs its beats in order', () => {
    for (const [row, seat] of SEATS) {
      const beats = flightRideBeats(row, seat);
      const b = (Object.keys(beats) as (keyof FlightRideBeats)[]).map((key) => beats[key]);
      for (let i = 1; i < b.length; i += 1) expect(b[i]).toBeGreaterThan(b[i - 1] ?? 0);
    }
  });

  it('is belted before the sign comes on, and stays belted until the sign goes off at the gate', () => {
    for (const [row, seat] of SEATS) {
      const b = flightRideBeats(row, seat);
      for (const f of frames(row, seat)) {
        if (f.airborne || f.rumble > 0) expect(f.belted).toBe(true);
      }
      expect(flightRideAt(b.signOn - 0.01, row, seat).belted).toBe(true);
      expect(flightRideAt(b.gate + 0.01, row, seat).sign).toBe(false);
      expect(flightRideAt(b.gate + 0.01, row, seat).belted).toBe(true);
    }
  });

  it('turns the sign on and off four times: taxi, climb, descent, gate', () => {
    const [row, seat] = SEATS[0];
    let flips = 0;
    let last = false;
    for (const f of frames(row, seat)) {
      if (f.sign !== last) flips += 1;
      last = f.sign;
    }
    expect(flips).toBe(4);
  });

  it('keeps him in his seat from take-off to the gate', () => {
    for (const [row, seat] of SEATS) {
      const places = flightSeatPlaces(row, seat);
      for (const f of frames(row, seat)) {
        if (f.phase === 'takeoff' || f.phase === 'cruise' || f.phase === 'landing') {
          expect(SEATED_POSES.has(f.player.pose)).toBe(true);
          expect(f.player.x).toBeCloseTo(places.seat[0], 6);
          expect(f.player.z).toBeCloseTo(places.seat[1], 6);
          expect(f.player.facing).toBe(0);
        }
      }
    }
  });

  it('only walks on the ground with the belt undone', () => {
    for (const [row, seat] of SEATS) {
      for (const f of frames(row, seat)) {
        if (f.player.speed > 0) {
          expect(f.belted).toBe(false);
          expect(f.airborne).toBe(false);
          expect(f.rumble).toBe(0);
        }
      }
    }
  });

  it('never teleports him', () => {
    for (const [row, seat] of SEATS) {
      const all = frames(row, seat);
      for (let i = 1; i < all.length; i += 1) {
        const a = all[i - 1]?.player;
        const b = all[i]?.player;
        if (a === undefined || b === undefined) continue;
        expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.12);
      }
    }
  });

  it('keeps the aisle walk short to the back row', () => {
    const b = flightRideBeats(AIRLINER_CABIN.rows - 1, 3);
    expect(b.atAisle - b.inAisle).toBeLessThanOrEqual(FLIGHT_RIDE.aisleMaxSeconds + 0.001);
  });

  it('starts on the bridge and ends on it', () => {
    const [row, seat] = SEATS[1];
    const places = flightSeatPlaces(row, seat);
    const first = flightRideAt(0, row, seat).player;
    const last = flightRideAt(flightRideSeconds(row, seat) + 1, row, seat);
    expect([first.x, first.z]).toEqual(places.bridge);
    expect(last.player.x).toBeCloseTo(places.bridge[0], 6);
    expect(last.player.aboard).toBe(false);
    expect(last.phase).toBe('done');
  });

  it('pitches up in the climb, is level in the cruise, and shakes on the runway', () => {
    const [row, seat] = SEATS[0];
    const b = flightRideBeats(row, seat);
    expect(flightRideAt((b.liftOff + b.signOff) / 2, row, seat).pitch).toBeGreaterThan(0.1);
    expect(flightRideAt((b.signOff + b.descent) / 2, row, seat).pitch).toBe(0);
    expect(flightRideAt((b.roll + b.liftOff) / 2, row, seat).rumble).toBeGreaterThan(0);
    expect(flightRideAt(b.touchdown + 0.01, row, seat).rumble).toBeGreaterThan(0.9);
    expect(flightRideAt((b.signOff + b.descent) / 2, row, seat).service).toBe(true);
    expect(flightRideAt(b.inAisle, row, seat).service).toBe(false);
  });
});

describe('the belt as he does it up and lets it go', () => {
  const b = flightRideBeats(4, 0);
  const drawn = (t: number): number | null => flightRideAt(t, 4, 0).beltDrawn;

  it('lies on the seat until his paws find it', () => {
    expect(drawn(b.belt)).toBeNull();
    expect(drawn(b.belt + FLIGHT_RIDE.beltReachAt - 0.01)).toBeNull();
  });

  it('is pulled round him, done up at the click, and stays done up', () => {
    let last = 0;
    for (let t = b.belt + FLIGHT_RIDE.beltReachAt; t < b.clicked; t += 0.1) {
      const now = drawn(t) ?? 0;
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now).toBeLessThan(1);
      last = now;
    }
    expect(drawn(b.clicked)).toBe(1);
    expect(drawn((b.clicked + b.unclicked) / 2)).toBe(1);
  });

  it('is let go after the unclick and lies down again', () => {
    expect(drawn(b.unclicked + FLIGHT_RIDE.beltLetGoSeconds / 2) ?? 1).toBeLessThan(1);
    expect(drawn(b.unclicked + FLIGHT_RIDE.beltLetGoSeconds + 0.01)).toBeNull();
  });
});

describe('through the aircraft door', () => {
  /** A raccoon's half width at the shoulders and belly, the widest of the cast. */
  const BODY_HALF_M = 0.27;
  /** Either side of the door's line: the fuselage wall and the bridge's mouth. */
  const WALL_BAND_M = 0.35;

  it('walks in and out square through the open door, never through its frame', () => {
    const clear = CABIN_ENTRY.doorWidthM / 2 - BODY_HALF_M;
    let crossing = 0;
    for (const [row, seat] of SEATS) {
      for (const f of frames(row, seat)) {
        /* Only in the entry ahead of the bulkhead: the window seats are as far out, further aft. */
        if (f.player.z < CABIN_FORWARD_Z) continue;
        if (Math.abs(f.player.x - FLIGHT_RIDE.doorX) > WALL_BAND_M) continue;
        crossing += 1;
        expect(Math.abs(f.player.z - CABIN_ENTRY.doorZ)).toBeLessThanOrEqual(clear);
      }
    }
    expect(crossing).toBeGreaterThan(0);
  });
});
