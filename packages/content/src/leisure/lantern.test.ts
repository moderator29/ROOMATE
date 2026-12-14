import { describe, expect, it } from 'vitest';
import { INTERIORS, PORTALS, interiorAt, liftPlateAt, stopAt } from '../building/index.js';
import { blocksWalking, standSpots } from '../apartment/footprint.js';
import {
  LANTERN_FLOOR_9,
  LANTERN_LOBBY,
  LANTERN_ROOF,
  LANTERN_ROOM_904,
  SEED_PLACES,
} from '../city/places.js';
import { MARKET_ROW } from '../city/market-row.js';
import { LANTERN_IDS, LANTERN_POOL } from './lantern.js';
import { LANTERN_KEYED_DOORS, LANTERN_STOPS } from './lift.js';
import { LANTERN_GUESTS, LANTERN_STAFF } from './people.js';
import { LANTERN_COPY, THE_LANTERN } from './stay.js';

const PLACES = [LANTERN_LOBBY, LANTERN_FLOOR_9, LANTERN_ROOM_904, LANTERN_ROOF];
const words = (line: string): number => line.split(/\s+/).filter(Boolean).length;

describe('the Lantern on the Row', () => {
  it('stands as a twelve-storey landmark with a place for every floor it draws', () => {
    const landmark = MARKET_ROW.landmarks.find((entry) => entry.id === 'the-lantern');
    expect(landmark?.floors).toBe(12);
    const ids = new Set(SEED_PLACES.map((place) => place.id));
    for (const place of PLACES) {
      expect(ids.has(place), place).toBe(true);
      expect(interiorAt(place), place).not.toBeNull();
    }
  });

  it('can be walked into from the street and out again', () => {
    expect(PORTALS.find((p) => p.id === 'street-lantern')?.to).toBe(LANTERN_LOBBY);
    expect(PORTALS.find((p) => p.id === 'lantern-out')?.from).toBe(LANTERN_LOBBY);
  });
});

describe('the Lantern’s lifts', () => {
  it('shows every storey on the plate, top first, and says why each shut one is shut', () => {
    expect(LANTERN_STOPS.map((stop) => stop.level)).toEqual([
      12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0,
    ]);
    for (const stop of LANTERN_STOPS) {
      if (stop.place !== null) continue;
      expect(words(stop.shutLine ?? ''), `${stop.name}`).toBeGreaterThan(0);
      expect(words(stop.shutLine ?? '')).toBeLessThanOrEqual(12);
    }
  });

  it('rides between every pair of served floors from both cars', () => {
    const served = LANTERN_STOPS.filter((stop) => stop.place !== null);
    for (const from of served) {
      for (const to of served) {
        if (from === to) continue;
        const cars = PORTALS.filter(
          (p) => p.kind === 'lift' && p.from === from.place && p.to === to.place,
        );
        expect(cars.length, `${from.name} to ${to.name}`).toBe(2);
      }
    }
  });

  it('finds its own plate from any of its floors, and Number 14 keeps its own', () => {
    for (const place of [LANTERN_LOBBY, LANTERN_FLOOR_9, LANTERN_ROOF]) {
      expect(liftPlateAt(place)).toBe(LANTERN_STOPS);
      expect(stopAt(place)).not.toBeNull();
    }
  });

  it('never makes a ride longer than the cap', () => {
    for (const portal of PORTALS.filter((p) => p.id.startsWith('lantern-lift'))) {
      expect(portal.seconds).toBeLessThanOrEqual(3.6);
      expect(portal.seconds).toBeGreaterThan(0.9);
    }
  });
});

describe('the Lantern’s rooms', () => {
  it('keys room 904’s door, and only that one', () => {
    expect(Object.keys(LANTERN_KEYED_DOORS)).toEqual(['lantern-904-in']);
    expect(PORTALS.find((p) => p.id === 'lantern-904-in')?.objectId).toBe(LANTERN_IDS.door904);
  });

  it('makes every lounger, step and seat somewhere a guest can be', () => {
    for (const slot of LANTERN_GUESTS) {
      if (slot.spot.kind !== 'seat') continue;
      const { objectId, seat } = slot.spot;
      const owner = Object.values(INTERIORS)
        .flatMap((interior) => interior.objects)
        .find((object) => object.id === objectId);
      expect(owner, slot.id).toBeDefined();
      expect(owner?.restAt?.[seat], `${slot.id} seat ${String(seat)}`).toBeDefined();
    }
  });

  it('puts every swimmer in the water, clear of the edge', () => {
    const halfW = LANTERN_POOL.width / 2 - LANTERN_POOL.coping - 0.3;
    const halfD = LANTERN_POOL.depth / 2 - LANTERN_POOL.coping - 0.3;
    for (const slot of LANTERN_GUESTS) {
      if (slot.spot.kind !== 'swim') continue;
      expect(Math.abs(slot.spot.x - LANTERN_POOL.x), slot.id).toBeLessThanOrEqual(halfW);
      expect(Math.abs(slot.spot.z - LANTERN_POOL.z), slot.id).toBeLessThanOrEqual(halfD);
    }
  });

  it('gives no two guests the same seat', () => {
    const seats = LANTERN_GUESTS.flatMap((slot) =>
      slot.spot.kind === 'seat' ? [`${slot.spot.objectId}#${String(slot.spot.seat)}`] : [],
    );
    expect(new Set(seats).size).toBe(seats.length);
  });

  it('stands no member of staff inside furniture', () => {
    for (const member of LANTERN_STAFF) {
      const interior = interiorAt(member.place);
      if (interior === null) throw new Error(member.place);
      const spots = standSpots(interior.objects);
      for (const object of interior.objects) {
        if (!blocksWalking(object, spots)) continue;
        const turned = Math.round(object.rotation / 90) % 2 !== 0;
        const hx = (turned ? object.depth : object.width) / 2;
        const hz = (turned ? object.width : object.depth) / 2;
        const inside =
          Math.abs(member.x - object.x) < hx - 0.05 && Math.abs(member.z - object.z) < hz - 0.05;
        expect(inside, `${member.id} stands inside ${object.id}`).toBe(false);
      }
    }
  });

  it('holds the pool, its loungers, towels, bins, signs and a bar on the roof', () => {
    const kinds = new Set(interiorAt(LANTERN_ROOF)?.objects.map((object) => object.kind));
    for (const kind of [
      'pool',
      'pool-ladder',
      'lounger',
      'parasol',
      'towel-stack',
      'park-bin',
      'pool-sign',
      'bar-counter',
      'locker',
      'shower',
      'planter-bed',
      'deck-steps',
    ] as const) {
      expect(kinds.has(kind), kind).toBe(true);
    }
  });
});

describe('the Lantern’s words', () => {
  it('keeps every line to twelve words', () => {
    const lines: string[] = [];
    const walk = (value: unknown): void => {
      if (typeof value === 'string') lines.push(value);
      else if (Array.isArray(value)) value.forEach(walk);
      else if (value !== null && typeof value === 'object') Object.values(value).forEach(walk);
    };
    walk(LANTERN_COPY);
    walk(THE_LANTERN.rooms.map((room) => [room.line, room.shutLine ?? '']));
    for (const line of lines) expect(words(line), line).toBeLessThanOrEqual(12);
  });

  it('prices everything in whole minor units', () => {
    for (const room of THE_LANTERN.rooms) expect(Number.isInteger(room.nightMinor)).toBe(true);
    for (const item of THE_LANTERN.bar) expect(Number.isInteger(item.priceMinor)).toBe(true);
  });
});
