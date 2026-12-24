import { describe, expect, it } from 'vitest';
import * as CONTENT from '../index.js';
import type { InteriorDef, InteriorObjectDef } from '../apartment/types.js';
import { INTERIORS, PORTALS, STREET_DOORS } from '../building/index.js';
import { INTERIOR_SETTINGS } from '../building/surround.js';
import { SEED_PLACES } from '../city/places.js';
import { DESTINATIONS } from '../destinations.js';
import { WORKERS, WORKPLACES } from '../atwork/index.js';
import { LANDLORD_HOME, LANDLORD_HOME_DOOR, LANDLORD_HOME_SPOTS } from './home.js';
import { KEYHOLE_BACK_SPOT, KEYHOLE_DESK_SPOT, KEYHOLE_DOOR, KEYHOLE_LETTINGS } from './office.js';
import { KEYHOLE_PLACE, LANDLORD_HOME_PLACE } from './places.js';
import { LANDLORD_AT_THE_DOOR, LANDLORD_ROUTINE, type LandlordVisitReason } from './routine.js';

const ROOMS: readonly [string, InteriorDef, { x: number; z: number }][] = [
  [KEYHOLE_PLACE, KEYHOLE_LETTINGS, KEYHOLE_DOOR],
  [LANDLORD_HOME_PLACE, LANDLORD_HOME, LANDLORD_HOME_DOOR],
];

/** The floor a solid piece covers, turned by its right-angle rotation. */
function footprint(object: InteriorObjectDef): { x: [number, number]; z: [number, number] } {
  const turned = Math.abs(object.rotation % 180) === 90;
  const w = turned ? object.depth : object.width;
  const d = turned ? object.width : object.depth;
  return { x: [object.x - w / 2, object.x + w / 2], z: [object.z - d / 2, object.z + d / 2] };
}

function overlaps(a: InteriorObjectDef, b: InteriorObjectDef): boolean {
  const fa = footprint(a);
  const fb = footprint(b);
  const slack = 0.02;
  return (
    fa.x[0] < fb.x[1] - slack &&
    fb.x[0] < fa.x[1] - slack &&
    fa.z[0] < fb.z[1] - slack &&
    fb.z[0] < fa.z[1] - slack
  );
}

const onFloor = (object: InteriorObjectDef): boolean =>
  object.solid === true && (object.elevation ?? 0) < 0.05 && object.kind !== 'door';

describe("the Landlord's places in the world", () => {
  for (const [place, interior] of ROOMS) {
    it(`${interior.id}: is an open place with an interior, a setting, a door and a map row`, () => {
      const row = SEED_PLACES.find((entry) => entry.id === place);
      expect(row?.status).toBe('open');
      expect(INTERIORS[place]).toBe(interior);
      expect(INTERIOR_SETTINGS[interior.id]).toBeDefined();
      expect(DESTINATIONS.some((entry) => entry.place === place)).toBe(true);
      const out = [...PORTALS, ...STREET_DOORS].find((portal) => portal.from === place);
      expect(out).toBeDefined();
      expect(interior.objects.some((object) => object.id === out?.objectId)).toBe(true);
      if (out?.to === null) expect(out.shutLine).toBeTruthy();
    });
  }

  it('puts his workplace at the office, posted at spots that are really in it', () => {
    const office = WORKPLACES.find((entry) => entry.id === 'keyhole-lettings');
    expect(office?.placeId).toBe(KEYHOLE_PLACE);
    expect(office?.built).toBe(true);
    const ids = office?.posts.map((post) => post.anchor) ?? [];
    expect(ids).toEqual([
      { kind: 'staff-spot', objectId: KEYHOLE_DESK_SPOT },
      { kind: 'staff-spot', objectId: KEYHOLE_BACK_SPOT },
    ]);
  });

  it('gives him a spot to stand at in every part of his day at home', () => {
    for (const spot of Object.values(LANDLORD_HOME_SPOTS)) {
      expect(LANDLORD_HOME.objects.find((object) => object.id === spot)?.kind, spot).toBe('staff');
    }
  });
});

describe('both interiors are furnished and walkable', () => {
  for (const [, interior, door] of ROOMS) {
    it(`${interior.id}: every room has furniture, small things and a light`, () => {
      for (const room of interior.rooms) {
        const inRoom = interior.objects.filter((object) => object.room === room.id);
        expect(inRoom.filter(onFloor).length, room.id).toBeGreaterThanOrEqual(2);
        expect(inRoom.length, room.id).toBeGreaterThanOrEqual(4);
        expect(
          inRoom.some((object) => object.kind === 'ceiling-light'),
          room.id,
        ).toBe(true);
      }
    });

    it(`${interior.id}: no two solid pieces share floor, and all stay on the plan`, () => {
      const solid = interior.objects.filter(onFloor);
      for (const [index, a] of solid.entries()) {
        const box = footprint(a);
        expect(box.x[0], a.id).toBeGreaterThanOrEqual(-0.01);
        expect(box.x[1], a.id).toBeLessThanOrEqual(interior.width + 0.01);
        expect(box.z[0], a.id).toBeGreaterThanOrEqual(-0.01);
        expect(box.z[1], a.id).toBeLessThanOrEqual(interior.depth + 0.01);
        for (const b of solid.slice(index + 1)) {
          expect(overlaps(a, b), `${a.id} overlaps ${b.id}`).toBe(false);
        }
      }
    });

    it(`${interior.id}: the way in is clear of furniture`, () => {
      const blocked = interior.objects.filter(onFloor).filter((object) => {
        const box = footprint(object);
        return (
          door.x > box.x[0] - 0.3 &&
          door.x < box.x[1] + 0.3 &&
          door.z > box.z[0] - 0.3 &&
          door.z < box.z[1] + 0.3
        );
      });
      expect(blocked.map((object) => object.id)).toEqual([]);
    });
  }
});

describe('his routine', () => {
  const { home, visits, precedence, rentRound } = LANDLORD_ROUTINE;

  it('runs his day at home in order', () => {
    expect(home.wakes).toBeLessThan(home.breakfastUntil);
    expect(home.breakfastUntil).toBeLessThan(home.ledgerUntil);
    expect(home.ledgerUntil).toBeLessThan(home.bed);
    expect(home.bed).toBeLessThan(24);
  });

  it('gives every visit a window inside his waking day, and every reason a rank', () => {
    const windowed = Object.keys(visits) as Exclude<LandlordVisitReason, 'rent'>[];
    expect([...precedence].sort()).toEqual([...windowed, 'rent'].sort());
    for (const reason of windowed) {
      const window = visits[reason];
      expect(window.from, reason).toBeGreaterThanOrEqual(home.wakes);
      expect(window.to, reason).toBeGreaterThan(window.from);
      expect(window.to, reason).toBeLessThanOrEqual(home.bed);
    }
  });

  it('takes rent on the round his own rota gives him', () => {
    const landlord = WORKERS.find((worker) => worker.id === 'landlord');
    expect(
      landlord?.rota.some(
        (shift) => shift.workplaceId === rentRound.workplaceId && shift.postId === rentRound.postId,
      ),
    ).toBe(true);
  });

  it('says something short at the door for every reason', () => {
    for (const line of Object.values(LANDLORD_AT_THE_DOOR)) {
      expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
    }
  });
});

describe('there is one Landlord', () => {
  it('lends his model to nobody else: no patient, passenger, diner or team lead', () => {
    const borrowed: string[] = [];
    const seen = new Set<unknown>();
    const walk = (value: unknown, path: string): void => {
      if (typeof value !== 'object' || value === null || seen.has(value)) return;
      seen.add(value);
      const record = value as Record<string, unknown>;
      if (record.model === 'landlord' && record.id !== 'landlord') borrowed.push(path);
      for (const [key, child] of Object.entries(record)) walk(child, `${path}.${key}`);
    };
    for (const [name, value] of Object.entries(CONTENT)) walk(value, name);
    expect(borrowed).toEqual([]);
  });
});
