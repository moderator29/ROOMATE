import { describe, expect, it } from 'vitest';
import {
  GROUND_FLOOR,
  HOME_BLOCK,
  HOME_BUILDING,
  HOME_FLOOR,
  HOME_UNIT,
  LAMPSIDE,
  MARKET_BUILDING,
  SECOND_CITY,
  SEED_CITY,
  SEED_COUNTRY,
  SEED_DISTRICT,
} from '@roomate/content';
import { WORLD } from '../world/place/arrive.ts';
import { mapPlaceOf, parentForLevel, planViewAt, worldGraphMapSource } from './mapSource.ts';
import { reachable } from './travelWorld.ts';

function placesIn(level: 'world' | 'city' | 'district' | 'building', parent: string) {
  const view = planViewAt(WORLD, level, parent);
  if (view === null) throw new Error(`no view inside ${parent}`);
  return view;
}

describe('the map reads the world graph', () => {
  it('offers all four levels, because all four have places inside them', () => {
    expect(worldGraphMapSource.levels()).toEqual(['world', 'city', 'district', 'building']);
  });

  it('the world level holds the cities', () => {
    const view = placesIn('world', SEED_COUNTRY);
    const ids = view.places.map((place) => place.id);
    expect(ids).toContain(SEED_CITY);
    expect(ids).toContain(SECOND_CITY);
    expect(view.level).toBe('world');
  });

  it('the city level holds the districts', () => {
    const view = placesIn('city', SEED_CITY);
    expect(view.places.map((place) => place.id)).toContain(SEED_DISTRICT);
    expect(view.places.map((place) => place.id)).toContain(LAMPSIDE);
  });

  it('the district level holds the blocks, and a block its buildings', () => {
    const district = placesIn('district', SEED_DISTRICT);
    expect(district.places.map((place) => place.id)).toContain(HOME_BLOCK);
    const block = placesIn('district', HOME_BLOCK);
    expect(block.level).toBe('district');
    expect(block.places.map((place) => place.id)).toContain(HOME_BUILDING);
  });

  it('the building level holds floors, then units, then rooms', () => {
    const building = placesIn('building', HOME_BUILDING);
    expect(building.places.map((place) => place.id)).toContain(HOME_FLOOR);
    const floor = placesIn('building', HOME_FLOOR);
    expect(floor.places.map((place) => place.id)).toContain(HOME_UNIT);
    const flat = placesIn('building', HOME_UNIT);
    expect(flat.places.length).toBeGreaterThan(5);
    expect(flat.places.every((place) => place.rect !== null)).toBe(true);
  });

  it('a room is tinted by what it is for, not by being a room', () => {
    const flat = placesIn('building', HOME_UNIT);
    const kitchen = flat.places.find((place) => place.id.endsWith('/kitchen'));
    expect(kitchen?.kind).toBe('cook');
  });

  it('turns a place into a footprint the way the contract says', () => {
    const node = [...WORLD.nodes.values()].find((candidate) => candidate.id === HOME_BLOCK);
    if (node === undefined) throw new Error('no block');
    const place = mapPlaceOf(WORLD, node);
    expect(place.rect).toEqual({
      x: [node.position.x - node.size.width / 2, node.position.x + node.size.width / 2],
      z: [node.position.z - node.size.depth / 2, node.position.z + node.size.depth / 2],
    });
    expect(place.parentId).toBe(SEED_DISTRICT);
    expect(place.hasInside).toBe(true);
  });

  it('refuses a view whose parent belongs to another level', () => {
    expect(planViewAt(WORLD, 'world', SEED_CITY)).toBeNull();
    expect(planViewAt(WORLD, 'building', SEED_DISTRICT)).toBeNull();
  });

  it('has nothing inside a room, so a room is never a view', () => {
    const flat = placesIn('building', HOME_UNIT);
    expect(flat.places.every((place) => !place.hasInside)).toBe(true);
  });

  it('opens at the player’s own address, whatever level is asked for', () => {
    // A level opens at the broader of the kinds it covers: the building the
    // player lives in, and the district their block is on.
    expect(parentForLevel(WORLD, 'building', HOME_UNIT)?.id).toBe(HOME_BUILDING);
    expect(parentForLevel(WORLD, 'district', HOME_UNIT)?.id).toBe(SEED_DISTRICT);
    expect(parentForLevel(WORLD, 'city', HOME_UNIT)?.id).toBe(SEED_CITY);
    expect(parentForLevel(WORLD, 'world', HOME_UNIT)?.id).toBe(SEED_COUNTRY);
  });
});

describe('what the map is allowed to offer', () => {
  it('every place it draws has a line of its own, and none of them is filler', () => {
    for (const node of WORLD.nodes.values()) {
      expect(node.line.length).toBeGreaterThan(8);
      expect(node.line.toLowerCase()).not.toContain('coming soon');
      expect(node.line.split(' ').length).toBeLessThanOrEqual(12);
    }
  });

  it('a place that is not open is drawn and never reachable', () => {
    for (const node of WORLD.nodes.values()) {
      const place = mapPlaceOf(WORLD, node);
      if (node.status === 'open') continue;
      expect(place.reachable).toBe(false);
      expect(reachable(node.id)).toBe(false);
    }
  });

  it('every open place is either travelled to or opened to get inside', () => {
    // No dead tile: a place the player cannot travel to must at least have
    // somewhere inside it that they can. A country and a city are frames
    // round what is in them; everything else is an address you stand at.
    for (const node of WORLD.nodes.values()) {
      if (node.status !== 'open') continue;
      const inside = node.children.some(
        (child) => WORLD.nodes.get(child)?.status === 'open',
      );
      expect(reachable(node.id) || inside).toBe(true);
    }
  });

  it('the places with no interior are reached at their door', () => {
    expect(reachable(MARKET_BUILDING)).toBe(true);
    expect(reachable(GROUND_FLOOR)).toBe(true);
  });
});
