import { describe, expect, it } from 'vitest';
import { FLAT_3B, HOME_LOT, HOME_UNIT, MARKET_BUILDING, SEED_PLACES } from '@roomate/content';
import {
  arrivalPosition,
  childrenOf,
  distanceBetween,
  placeOf,
  placesOfKind,
  routeBetween,
  worldGraphFrom,
  worldPosition,
  type RawPlaceDef,
} from './graph.js';
import { placeId } from './address.js';

const graph = worldGraphFrom(SEED_PLACES);

describe('the world graph', () => {
  it('mounts Flat 3B as a unit without changing the apartment', () => {
    const flat = placeOf(graph, placeId(...HOME_UNIT.split('/')));
    expect(flat?.kind).toBe('unit');
    expect(flat?.size.width).toBe(FLAT_3B.width);
    expect(flat?.venue?.ref).toBe(FLAT_3B.id);
    expect(childrenOf(graph, placeId(...HOME_UNIT.split('/')))).toHaveLength(FLAT_3B.rooms.length);
  });

  it('refuses a place whose parent is missing', () => {
    const orphan: RawPlaceDef[] = [
      {
        id: 'mainland/riverside',
        name: 'Riverside',
        line: 'A city.',
        position: { x: 0, y: 0, z: 0 },
        size: { width: 1, depth: 1 },
        arrival: { x: 0, z: 0, facing: 0 },
        status: 'open',
      },
    ];
    expect(() => worldGraphFrom(orphan)).toThrow(/no parent/);
  });

  it('sums a position down the chain', () => {
    const flat = placeId(...HOME_UNIT.split('/'));
    const here = worldPosition(graph, flat);
    // The block sits on Number 14's measured lot and the flat is centred on its building.
    expect(here.x).toBeCloseTo(HOME_LOT.x - FLAT_3B.width / 2, 5);
    expect(here.y).toBeCloseTo(3.1 * 3, 5);
  });

  it('gives an arrival point in world metres, facing in radians', () => {
    const arrival = arrivalPosition(graph, placeId(...HOME_UNIT.split('/')));
    expect(arrival.x).toBeCloseTo(HOME_LOT.x - FLAT_3B.width / 2 + 1, 5);
    expect(arrival.z).toBeCloseTo(HOME_LOT.z - FLAT_3B.depth / 2 + 2.7, 5);
    expect(arrival.facing).toBeCloseTo(Math.PI / 2, 5);
  });

  it('routes from the flat to the market through the places between', () => {
    const route = routeBetween(
      graph,
      placeId(...HOME_UNIT.split('/')),
      placeId(...MARKET_BUILDING.split('/')),
    );
    expect(route[0]).toBe(HOME_UNIT);
    expect(route[route.length - 1]).toBe(MARKET_BUILDING);
    expect(route).toContain('mainland/riverside/market-row');
  });

  it('measures the walk to the market in metres', () => {
    const metres = distanceBetween(
      graph,
      placeId(...HOME_UNIT.split('/')),
      placeId(...MARKET_BUILDING.split('/')),
    );
    // Number 14 and the market hall share the Row's north kerb, 62 m apart.
    expect(metres).toBeGreaterThan(55);
    expect(metres).toBeLessThan(90);
  });

  it('lists every unit in the city', () => {
    const units = placesOfKind(graph, placeId('mainland', 'riverside'), 'unit');
    expect(units.map((unit) => unit.id)).toContain(HOME_UNIT);
  });
});
