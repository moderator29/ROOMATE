import { describe, expect, it } from 'vitest';
import { INTERIORS, PORTALS, interiorAt, liftPlateAt, stopAt } from '../building/index.js';
import { blocksWalking, standSpots } from '../apartment/footprint.js';
import {
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
  SEED_PLACES,
} from '../city/places.js';
import { MARKET_ROW } from '../city/market-row.js';
import { OVERNIGHT_IDS, OVERNIGHT_POOL } from './overnight.js';
import { OVERNIGHT_KEYED_DOORS, OVERNIGHT_STOPS } from './lift.js';
import { OVERNIGHT_GUESTS, OVERNIGHT_STAFF } from './people.js';
import { OVERNIGHT_COPY, THE_OVERNIGHT } from './stay.js';
import { OVERNIGHT_COLOURS } from './colours.js';
import { brandById } from '../brands/index.js';

const PLACES = [OVERNIGHT_LOBBY, OVERNIGHT_FLOOR_9, OVERNIGHT_ROOM_904, OVERNIGHT_ROOF];
const words = (line: string): number => line.split(/\s+/).filter(Boolean).length;

describe('the Overnight on the Row', () => {
  it('stands as a twelve-storey landmark with a place for every floor it draws', () => {
    const landmark = MARKET_ROW.landmarks.find((entry) => entry.id === 'the-overnight');
    expect(landmark?.floors).toBe(12);
    const ids = new Set(SEED_PLACES.map((place) => place.id));
    for (const place of PLACES) {
      expect(ids.has(place), place).toBe(true);
      expect(interiorAt(place), place).not.toBeNull();
    }
  });

  it('can be walked into from the street and out again', () => {
    expect(PORTALS.find((p) => p.id === 'street-overnight')?.to).toBe(OVERNIGHT_LOBBY);
    expect(PORTALS.find((p) => p.id === 'overnight-out')?.from).toBe(OVERNIGHT_LOBBY);
  });
});

describe('the Overnight’s lifts', () => {
  it('shows every storey on the plate, top first, and says why each shut one is shut', () => {
    expect(OVERNIGHT_STOPS.map((stop) => stop.level)).toEqual([
      12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0,
    ]);
    for (const stop of OVERNIGHT_STOPS) {
      if (stop.place !== null) continue;
      expect(words(stop.shutLine ?? ''), `${stop.name}`).toBeGreaterThan(0);
      expect(words(stop.shutLine ?? '')).toBeLessThanOrEqual(12);
    }
  });

  it('rides between every pair of served floors from both cars', () => {
    const served = OVERNIGHT_STOPS.filter((stop) => stop.place !== null);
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
    for (const place of [OVERNIGHT_LOBBY, OVERNIGHT_FLOOR_9, OVERNIGHT_ROOF]) {
      expect(liftPlateAt(place)).toBe(OVERNIGHT_STOPS);
      expect(stopAt(place)).not.toBeNull();
    }
  });

  it('never makes a ride longer than the cap', () => {
    for (const portal of PORTALS.filter((p) => p.id.startsWith('overnight-lift'))) {
      expect(portal.seconds).toBeLessThanOrEqual(3.6);
      expect(portal.seconds).toBeGreaterThan(0.9);
    }
  });
});

describe('the Overnight’s rooms', () => {
  it('keys room 904’s door, and only that one', () => {
    expect(Object.keys(OVERNIGHT_KEYED_DOORS)).toEqual(['overnight-904-in']);
    expect(PORTALS.find((p) => p.id === 'overnight-904-in')?.objectId).toBe(OVERNIGHT_IDS.door904);
  });

  it('makes every lounger, step and seat somewhere a guest can be', () => {
    for (const slot of OVERNIGHT_GUESTS) {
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
    const halfW = OVERNIGHT_POOL.width / 2 - OVERNIGHT_POOL.coping - 0.3;
    const halfD = OVERNIGHT_POOL.depth / 2 - OVERNIGHT_POOL.coping - 0.3;
    for (const slot of OVERNIGHT_GUESTS) {
      if (slot.spot.kind !== 'swim') continue;
      expect(Math.abs(slot.spot.x - OVERNIGHT_POOL.x), slot.id).toBeLessThanOrEqual(halfW);
      expect(Math.abs(slot.spot.z - OVERNIGHT_POOL.z), slot.id).toBeLessThanOrEqual(halfD);
    }
  });

  it('gives no two guests the same seat', () => {
    const seats = OVERNIGHT_GUESTS.flatMap((slot) =>
      slot.spot.kind === 'seat' ? [`${slot.spot.objectId}#${String(slot.spot.seat)}`] : [],
    );
    expect(new Set(seats).size).toBe(seats.length);
  });

  it('stands no member of staff inside furniture', () => {
    for (const member of OVERNIGHT_STAFF) {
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
    const kinds = new Set(interiorAt(OVERNIGHT_ROOF)?.objects.map((object) => object.kind));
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

describe('the Overnight’s words', () => {
  it('keeps every line to twelve words', () => {
    const lines: string[] = [];
    const walk = (value: unknown): void => {
      if (typeof value === 'string') lines.push(value);
      else if (Array.isArray(value)) value.forEach(walk);
      else if (value !== null && typeof value === 'object') Object.values(value).forEach(walk);
    };
    walk(OVERNIGHT_COPY);
    walk(THE_OVERNIGHT.rooms.map((room) => [room.line, room.shutLine ?? '']));
    for (const line of lines) expect(words(line), line).toBeLessThanOrEqual(12);
  });

  it('prices everything in whole minor units', () => {
    for (const room of THE_OVERNIGHT.rooms) expect(Number.isInteger(room.nightMinor)).toBe(true);
    for (const item of THE_OVERNIGHT.bar) expect(Number.isInteger(item.priceMinor)).toBe(true);
  });
});

describe('the Overnight is the bible’s hotel, not a fork of it', () => {
  const brand = brandById('the-overnight');

  it('charges the bible’s night and pours the bible’s menu', () => {
    const night = brand?.services?.find((line) => line.id === 'the-overnight-night');
    expect(night).toBeDefined();
    expect(THE_OVERNIGHT.rooms.find((room) => room.id === 'double')?.nightMinor).toBe(
      night?.priceMinor,
    );
    expect(THE_OVERNIGHT.bar.map((item) => [item.id, item.priceMinor])).toEqual(
      (brand?.menu ?? []).map((line) => [line.id, line.priceMinor]),
    );
    expect(THE_OVERNIGHT.name).toBe(brand?.name);
  });

  it('paints in the bible’s plum, brass and cream', () => {
    expect(OVERNIGHT_COLOURS.plum).toBe(brand?.palette.primary);
    expect(OVERNIGHT_COLOURS.brass).toBe(brand?.palette.secondary);
    expect(OVERNIGHT_COLOURS.glow).toBe(brand?.palette.accent);
  });
});
