/**
 * The one destination registry: the shipped content agrees with itself, and
 * every way it could disagree is caught.
 */

import { describe, expect, it } from 'vitest';
import {
  DESTINATIONS,
  GROCER,
  HOME_BUILDING,
  HOME_UNIT,
  HOSPITAL,
  KERB_DESTINATIONS,
  LAMPSIDE,
  MARKET_BUILDING,
  SEED_CITY,
  SEED_DISTRICT,
  SEED_PLACES,
  TERN_12A,
  TERN_BLOCK,
  VENUES,
  type DestinationEntry,
} from '@roomate/content';
import { registryProblems } from './check.js';
import {
  buildRegistry,
  defaultRegistryInput,
  STOP_PREFIX,
  type RegistryInput,
} from './registry.js';

const input = defaultRegistryInput();
const registry = buildRegistry(input);

function withEntries(entries: readonly DestinationEntry[]): RegistryInput {
  return { ...input, entries };
}

describe('the shipped registry', () => {
  it('has no mismatches', () => {
    expect(registryProblems(input)).toEqual([]);
  });

  it('copies nothing from the places: name and line come from SEED_PLACES', () => {
    for (const record of registry.records) {
      if (record.source !== 'place') continue;
      const place = SEED_PLACES.find((candidate) => candidate.id === record.place);
      expect(place?.name, record.id).toBe(record.name);
      expect(place?.line, record.id).toBe(record.line);
    }
  });

  it('lists every venue, and reads each venue’s hours', () => {
    for (const venue of VENUES) {
      const record = registry.byId.get(venue.place);
      expect(record, venue.place).toBeDefined();
      expect(record?.hours).toEqual(venue.hours);
    }
  });

  it('places the flat inside Number 14, in Market Row, in Riverside', () => {
    const flat = registry.byId.get(HOME_UNIT);
    expect(flat?.district).toBe(SEED_DISTRICT);
    expect(flat?.city).toBe(SEED_CITY);
    expect(flat?.filter).toBe('housing');
  });

  it('gives the market hall and the grocer different marks', () => {
    expect(registry.byId.get(MARKET_BUILDING)?.mark).not.toBe(registry.byId.get(GROCER)?.mark);
  });

  it('opens a home built ahead of its listed district, and nothing else in it', () => {
    // Tower Quay is listed; Studio 12A says it is open, its block does not.
    expect(registry.byId.get(TERN_12A)?.stage).toBe('open');
    expect(registry.byId.get(TERN_BLOCK)?.stage ?? 'planned').toBe('planned');
  });

  it('gives every record a stage the map reads: open, built, planned or locked', () => {
    expect(registry.byId.get(GROCER)?.stage).toBe('open');
    expect(registry.byId.get(LAMPSIDE)?.stage).toBe('planned');
    expect(registry.byId.get(SEED_CITY)?.stage).toBe('built');
    for (const record of registry.records) {
      expect(['open', 'built', 'planned', 'locked'], record.id).toContain(record.stage);
    }
    const locked = buildRegistry(
      withEntries(
        DESTINATIONS.map((entry) =>
          entry.place === GROCER ? { ...entry, stage: 'locked' as const } : entry,
        ),
      ),
    );
    expect(locked.byId.get(GROCER)?.stage).toBe('locked');
  });

  it('never offers a listed district a way there', () => {
    expect(registry.byId.get(LAMPSIDE)?.status).toBe('listed');
    expect(registry.byId.get(LAMPSIDE)?.reachedBy).toEqual([]);
  });

  it('offers the Loop only where a kerb serves the place', () => {
    expect(registry.byId.get(MARKET_BUILDING)?.reachedBy).toContain('loop');
    expect(registry.byId.get(HOSPITAL)?.reachedBy).not.toContain('loop');
    // The home kerb serves Number 14, so it serves the flat inside it.
    expect(registry.byId.get(HOME_UNIT)?.stops).toContain('block-gate');
  });

  it('turns every Loop kerb into a transport destination behind a real place', () => {
    const stops = registry.records.filter((record) => record.source === 'stop');
    expect(stops.length).toBeGreaterThan(0);
    for (const stop of stops) {
      expect(stop.id.startsWith(STOP_PREFIX)).toBe(true);
      expect(stop.filter).toBe('transport');
      expect(registry.places.has(stop.place)).toBe(true);
    }
    expect(registry.byId.get(`${STOP_PREFIX}block-gate`)?.place).toBe(HOME_BUILDING);
  });

  it('keeps the Kerb’s list a view of the places, never a second list', () => {
    for (const kerb of KERB_DESTINATIONS) {
      const place = SEED_PLACES.find((candidate) => candidate.id === kerb.placeId);
      expect(place, kerb.id).toBeDefined();
      expect(kerb.line).toBe(place?.line);
    }
    const lampside = KERB_DESTINATIONS.find((kerb) => kerb.placeId === LAMPSIDE);
    expect(lampside?.x).toBe(registry.byId.get(LAMPSIDE)?.point.x);
    expect(lampside?.walkable).toBe(false);
  });

  it('keeps every activity short and real', () => {
    for (const entry of DESTINATIONS) {
      expect(entry.activities.length, entry.place).toBeLessThanOrEqual(4);
      for (const activity of entry.activities) {
        expect(activity.split(' ').length, activity).toBeLessThanOrEqual(4);
      }
    }
  });
});

describe('the mismatches it refuses', () => {
  it('a destination with no place behind it', () => {
    const ghost: DestinationEntry = {
      place: `${SEED_DISTRICT}/block-z/nowhere`,
      purpose: 'food',
      prominence: 'local',
      hours: 'always',
      activities: [],
      keywords: [],
    };
    expect(registryProblems(withEntries([...DESTINATIONS, ghost]))).toContain(
      `Destination ${ghost.place} has no place behind it.`,
    );
  });

  it('a venue place the registry forgot', () => {
    const missing = DESTINATIONS.filter((entry) => entry.place !== GROCER);
    expect(registryProblems(withEntries(missing))).toContain(
      `Place ${GROCER} is a destination but the registry does not list it.`,
    );
  });

  it('a place entered twice', () => {
    const grocer = DESTINATIONS.find((entry) => entry.place === GROCER);
    if (grocer === undefined) throw new Error('grocer entry missing');
    expect(registryProblems(withEntries([...DESTINATIONS, grocer]))).toContain(
      `Destination ${GROCER} is entered 2 times.`,
    );
  });

  it('two lists disagreeing about hours', () => {
    const lying = DESTINATIONS.map((entry) =>
      entry.place === GROCER ? { ...entry, hours: 'always' as const } : entry,
    );
    expect(registryProblems(withEntries(lying))).toContain(
      `Destination ${GROCER} says it never shuts, but its venue keeps hours.`,
    );
    const inventing = DESTINATIONS.map((entry) =>
      entry.place === HOSPITAL ? { ...entry, hours: 'venue' as const } : entry,
    );
    expect(registryProblems(withEntries(inventing))).toContain(
      `Destination ${HOSPITAL} reads venue hours, but no venue trades there.`,
    );
  });

  it('a stop serving a place that does not exist', () => {
    const stray = {
      id: 'stray',
      name: 'Stray',
      place: `${SEED_DISTRICT}/block-z`,
      at: { x: 0, z: 0 },
      lines: ['x'],
      mode: 'loop' as const,
    };
    expect(registryProblems({ ...input, stops: [...input.stops, stray] })).toContain(
      `Stop stray serves ${SEED_DISTRICT}/block-z, which is not a place.`,
    );
  });

  it('a place filed under no category, or under the wrong one', () => {
    const unfiled = DESTINATIONS.map((entry) =>
      entry.place === GROCER
        ? { ...entry, purpose: 'nothing' as unknown as DestinationEntry['purpose'] }
        : entry,
    );
    expect(registryProblems(withEntries(unfiled))).toContain(
      `Destination ${GROCER} is filed under no category.`,
    );
    const areaShop = DESTINATIONS.map((entry) =>
      entry.place === GROCER ? { ...entry, purpose: 'area' as const } : entry,
    );
    expect(registryProblems(withEntries(areaShop))).toContain(
      `Destination ${GROCER} is filed as area, which does not fit a building.`,
    );
  });

  it('every shipped record carries one of the eight filters, or area for a district or city', () => {
    for (const record of registry.records) {
      const isArea = record.kind === 'city' || record.kind === 'district';
      expect(record.filter, record.id).toBeTruthy();
      expect(record.filter === 'area', record.id).toBe(isArea);
    }
  });

  it('an open place the map cannot reach', () => {
    const doors = new Map([[MARKET_BUILDING, { x: 30, z: 18, facing: 0 }]]);
    const problems = registryProblems({ ...input, doors });
    expect(problems).toContain(`Destination ${GROCER} has no door in the world to arrive at.`);
    expect(problems).not.toContain(
      `Destination ${MARKET_BUILDING} has no door in the world to arrive at.`,
    );
  });
});
