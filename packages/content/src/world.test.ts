import { describe, expect, it } from 'vitest';
import { FLAT_3B } from './apartment/flat-3b.js';
import { WORLD_AREAS, findPlace, getArea, placeAt, placeOfObject } from './world.js';

describe('the world map', () => {
  it('lists the flat, built off the apartment the simulation walks in', () => {
    const flat = getArea(FLAT_3B.id);
    expect(flat).toBeDefined();
    expect(flat?.places.map((place) => place.id)).toEqual(FLAT_3B.rooms.map((room) => room.id));
    expect(flat?.width).toBe(FLAT_3B.width);
  });

  it('only ever lists an area a player can reach, and an exit to one of them', () => {
    const ids = new Set(WORLD_AREAS.map((area) => area.id));
    for (const area of WORLD_AREAS) {
      for (const exit of area.exits) {
        expect(ids.has(exit.to)).toBe(true);
      }
    }
  });

  it('gives every place a name and a line', () => {
    for (const area of WORLD_AREAS) {
      for (const place of area.places) {
        expect(place.name.length).toBeGreaterThan(0);
        expect(place.line.split(' ').length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('finds the place a point falls in, and nothing outside the plan', () => {
    const flat = getArea(FLAT_3B.id);
    if (flat === undefined) throw new Error('The flat is always an area.');
    expect(placeAt(flat, 0.5, 0.5)?.id).toBe('hall');
    expect(placeAt(flat, 10, 7)?.id).toBe('bathroom');
    expect(placeAt(flat, 99, 99)).toBeNull();
  });

  it('finds a place by id wherever it is', () => {
    expect(findPlace('kitchen')?.name).toBe('Kitchen');
    expect(findPlace('nowhere')).toBeNull();
  });
});

describe('furniture', () => {
  it('says which room a bed is in', () => {
    expect(placeOfObject('bed-a')?.id).toBe('bedroom-a');
    expect(placeOfObject('sofa')?.id).toBe('living');
    expect(placeOfObject('nothing')).toBeNull();
  });
});
