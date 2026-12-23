import { describe, expect, it } from 'vitest';
import * as content from '@roomate/content';
import {
  AIRPORT_CROWD,
  FLAT_3B,
  GREEN_CRATE_CROWD,
  HOME_UNIT,
  LANDLORD_HOME,
  LONG_NIGHT_CROWD,
  MARKET_HALL_CROWD,
  bustleBusyAt,
  type PlaceCrowdDef,
} from '@roomate/content';
import { navGridFor, type CrowdPerson } from '@roomate/sim';
import { landlordCrowd } from '../landlord/landlordCrowd.ts';
import { insideObject } from './crowdPlan.ts';
import { createPlaceBustle, type PlaceBustle } from './placeBustle.ts';

/** Every place with a passing crowd. A new one goes here. */
/** With an hour it is full at. */
const BUSTLING: readonly [string, PlaceCrowdDef, number][] = [
  ['airport', AIRPORT_CROWD, 8],
  ['market hall', MARKET_HALL_CROWD, 8],
  ['Green Crate', GREEN_CRATE_CROWD, 12],
  ['Long Night', LONG_NIGHT_CROWD, 21],
];

const STEP = 0.25;

function run(
  crowd: PlaceCrowdDef,
  hour: number,
  seconds: number,
  look: (people: readonly CrowdPerson[], t: number) => void,
): PlaceBustle {
  const bustle = createPlaceBustle(crowd);
  if (bustle === null) throw new Error('no bustle');
  for (let t = 0; t <= seconds; t += STEP) {
    bustle.step(t, hour);
    look(bustle.people, t);
  }
  return bustle;
}

describe.each(BUSTLING)('the passing crowd at the %s', (_, crowd, full) => {
  const def = crowd.bustle;
  if (def === undefined) throw new Error('no bustle');
  const grid = navGridFor(crowd.interior);
  const solids = crowd.interior.objects.filter((o) => o.solid === true && o.kind !== 'staff');
  const seatObjects = new Set(def.seats.flatMap((group) => group.objects));
  const doorPoints = def.doors.flatMap((door) => {
    const rad = (door.inward * Math.PI) / 180;
    return [
      { x: door.x, z: door.z },
      { x: door.x - Math.sin(rad) * door.outsideM, z: door.z - Math.cos(rad) * door.outsideM },
    ];
  });
  const nearDoor = (p: { x: number; z: number }, by: number): boolean =>
    doorPoints.some((d) => Math.hypot(p.x - d.x, p.z - d.z) <= by) ||
    def.doors.some((door) => {
      /* On the straight walk in from outside: along the door's own line. */
      const rad = (door.inward * Math.PI) / 180;
      const along = (p.x - door.x) * Math.sin(rad) + (p.z - door.z) * Math.cos(rad);
      const across = (p.x - door.x) * Math.cos(rad) - (p.z - door.z) * Math.sin(rad);
      return along <= 0.2 && along >= -door.outsideM - 0.2 && Math.abs(across) < 0.2;
    });

  it('is busy at the busy hours and quiet, never empty, at night', () => {
    const counted = (hour: number): number => {
      let total = 0;
      let frames = 0;
      run(crowd, hour, 240, (people, t) => {
        if (t < 120) return;
        total += people.length;
        frames += 1;
      });
      return total / frames;
    };
    const day = counted(full);
    const night = counted(4);
    expect(day).toBeGreaterThan(def.people * bustleBusyAt(def, full) * 0.45);
    expect(night).toBeGreaterThan(0.5);
    expect(night).toBeLessThan(day / 3);
  });

  it('never stands or walks in the furniture, a wall, or the staff', () => {
    run(crowd, 13, 360, (people, t) => {
      if (t % 1 !== 0) return;
      for (const p of people) {
        if (p.activity === 'sitting') continue;
        if (nearDoor(p, 0.6)) continue;
        for (const o of solids) {
          if (seatObjects.has(o.id) && insideObject(o, p.x, p.z, 0.6)) continue;
          expect(insideObject(o, p.x, p.z, 0.05), `${p.id} at ${String(t)}s in ${o.id}`).toBe(
            false,
          );
        }
        /* On the player's own walkable floor, give or take the corner of a cell. */
        const col = Math.floor(p.x / grid.cell);
        const row = Math.floor(p.z / grid.cell);
        let onFloor = false;
        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            if (grid.walkable[(row + dr) * grid.cols + col + dc] === 1) onFloor = true;
          }
        }
        const seatNear = solids.some(
          (o) => seatObjects.has(o.id) && insideObject(o, p.x, p.z, 0.8),
        );
        expect(onFloor || seatNear, `${p.id} at ${String(t)}s off the floor`).toBe(true);
        for (const s of crowd.posted) {
          expect(Math.hypot(p.x - s.x, p.z - s.z), `${p.id} through ${s.id}`).toBeGreaterThan(0.3);
        }
      }
    });
  }, 30_000);

  it('never seats two people on one seat', () => {
    run(crowd, 13, 600, (people) => {
      const sitting = people.filter((p) => p.activity === 'sitting');
      for (let i = 0; i < sitting.length; i += 1) {
        for (let j = i + 1; j < sitting.length; j += 1) {
          const a = sitting[i];
          const b = sitting[j];
          if (a === undefined || b === undefined) continue;
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.3);
        }
      }
    });
  });

  it('comes and goes only by the doors, outside the light', () => {
    let before = new Map<string, { x: number; z: number }>();
    run(crowd, 13, 600, (people, t) => {
      const now = new Map(people.map((p) => [p.id, { x: p.x, z: p.z }]));
      if (t > 0) {
        for (const [id, at] of now) {
          if (!before.has(id)) expect(nearDoor(at, 0.4), `${id} appeared mid-floor`).toBe(true);
        }
        for (const [id, at] of before) {
          if (!now.has(id)) expect(nearDoor(at, 0.4), `${id} vanished mid-floor`).toBe(true);
        }
      }
      before = now;
    });
  });

  it('reaches every stop and every seat it declares', { timeout: 30_000 }, () => {
    const reached = new Set<string>();
    run(crowd, 13, 2400, (people) => {
      for (const p of people) {
        if (p.speed > 0) continue;
        for (const spot of def.spots) {
          if (Math.hypot(p.x - spot.x, p.z - spot.z) <= spot.spread + 0.05) reached.add(spot.id);
        }
        if (p.activity !== 'sitting') continue;
        for (const group of def.seats) {
          const hit = group.objects.some((id) => {
            const o = solids.find((s) => s.id === id);
            return o !== undefined && insideObject(o, p.x, p.z, 0.5);
          });
          if (hit) reached.add(group.id);
        }
      }
    });
    const declared = [...def.spots.map((s) => s.id), ...def.seats.map((s) => s.id)];
    expect(declared.filter((id) => !reached.has(id))).toEqual([]);
  });

  it('pulls cases at the airport and carries things elsewhere', () => {
    const carried = new Set<string>();
    run(crowd, 13, 300, (people) => {
      for (const p of people) if (p.carry !== undefined) carried.add(p.carry);
    });
    expect(carried.size).toBeGreaterThan(0);
  });
});

describe('the flat stays just the roommates', () => {
  it('has no passing crowd in any home', () => {
    const homes = new Set([FLAT_3B.id, LANDLORD_HOME.id]);
    const withBustle = Object.values(content).filter(
      (value): value is PlaceCrowdDef =>
        typeof value === 'object' && value !== null && 'interior' in value && 'bustle' in value,
    );
    expect(withBustle.length).toBeGreaterThan(0);
    for (const crowd of withBustle) expect(homes.has(crowd.interior.id)).toBe(false);
  });

  it('puts nobody of the landlord crowd in the flat', () => {
    expect(landlordCrowd(HOME_UNIT, { at: 'home', place: HOME_UNIT, spot: 'sofa' })).toBeNull();
  });
});
