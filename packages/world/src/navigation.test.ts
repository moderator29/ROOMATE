/**
 * The registry against the street the generator really builds: every Market
 * Row destination has a door, every door stands on its own lot, and the
 * navigation package reads the place tree the way the world graph does.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, SEED_DISTRICT, SEED_PLACES } from '@roomate/content';
import {
  NAV_PLACE_KINDS,
  buildRegistry,
  chainOf,
  cityPointOf,
  defaultRegistryInput,
  kindOfId,
  placeBook,
  registryProblems,
  walkRoute,
} from '@roomate/sim';
import { PLACE_KINDS, placeId } from './address.js';
import { generateDistrict } from './district/generate.js';
import { worldGraphFrom, worldPosition } from './graph.js';
import { districtDoors, districtStreets } from './navigation.js';

const LAYOUT = generateDistrict(MARKET_ROW);
const DOORS = districtDoors(LAYOUT);
const INPUT = defaultRegistryInput(DOORS);
const REGISTRY = buildRegistry(INPUT);
const GRAPH = worldGraphFrom(SEED_PLACES);
/** A door stands within half its owner's footprint plus a pavement of the owner's centre. */
const PAVEMENT_M = 4;

describe('the registry against the generated Market Row', () => {
  it('has no mismatches once the real doors are in', () => {
    expect(registryProblems(INPUT)).toEqual([]);
  });

  it('gives every open Market Row destination a door near its own place', () => {
    const inRow = REGISTRY.records.filter(
      (record) =>
        record.district === SEED_DISTRICT &&
        record.kind !== 'district' &&
        record.source === 'place',
    );
    expect(inRow.length).toBeGreaterThan(5);
    for (const record of inRow) {
      expect(record.door, record.id).not.toBeNull();
      if (record.door === null) continue;
      // The door is on the place's own frontage: never across the street.
      // Measured from the place that owns the door: the flat's is Number 14's.
      const owner =
        [...chainOf(record.place)].reverse().find((id) => DOORS.has(id)) ?? record.place;
      const at = cityPointOf(placeBook(SEED_PLACES), owner);
      const size = SEED_PLACES.find((place) => place.id === owner)?.size ?? { width: 0, depth: 0 };
      const reach = Math.max(size.width, size.depth) / 2 + PAVEMENT_M;
      const gap = Math.hypot(record.door.x - at.x, record.door.z - at.z);
      expect(gap, record.id).toBeLessThan(reach);
    }
  });

  it('measures walks between doors along the streets', () => {
    const network = districtStreets(LAYOUT, { x: 0, z: 0 });
    const doors = REGISTRY.records.filter(
      (record) => record.door !== null && record.district === SEED_DISTRICT,
    );
    for (const a of doors.slice(0, 6)) {
      for (const b of doors.slice(0, 6)) {
        if (a.door === null || b.door === null || a.id === b.id) continue;
        const route = walkRoute(network, a.door, b.door);
        expect(route.basis, `${a.id} to ${b.id}`).toBe('street');
        expect(route.metres).toBeGreaterThanOrEqual(
          Math.hypot(a.door.x - b.door.x, a.door.z - b.door.z) - 1e-6,
        );
      }
    }
  });
});

describe('navigation reads the place tree the way the world graph does', () => {
  it('has the same kinds, in the same order', () => {
    expect([...NAV_PLACE_KINDS]).toEqual([...PLACE_KINDS]);
  });

  it('puts every place at the same point', () => {
    const book = placeBook(SEED_PLACES);
    for (const place of SEED_PLACES) {
      const id = placeId(...place.id.split('/'));
      const ours = cityPointOf(book, place.id);
      const theirs = worldPosition(GRAPH, id);
      expect(ours.x, place.id).toBeCloseTo(theirs.x, 6);
      expect(ours.z, place.id).toBeCloseTo(theirs.z, 6);
      expect(kindOfId(place.id), place.id).toBe(GRAPH.nodes.get(id)?.kind);
    }
  });
});
