import { describe, expect, it } from 'vitest';
import {
  AIRPORT_TERMINAL,
  APARTMENT_TOWER,
  BUILDING_DESIGNS,
  CAR_PARK,
  ESCALATOR,
  LIFT,
  STAIR,
  STOREY_HEIGHT,
  TERN_HOUSE,
  TERN_HOUSE_STUDIO_FLOOR,
  TOWER_GLASS,
  type BuildingDesign,
  type KitTier,
} from '@roomate/content';
import { assembleBuilding } from './assemble.js';
import type { BuildingPlacement } from './types.js';

const TIERS: readonly KitTier[] = ['near', 'mid', 'far'];

function at(design: BuildingDesign, facing: 0 | 1 | 2 | 3 = 0): BuildingPlacement {
  return { id: `v-${design.id}`, design, x: 30, z: 12, facing };
}

describe('the shared vertical kit', () => {
  it('gives every building of more than one storey a way up', () => {
    const tall = [TOWER_GLASS, APARTMENT_TOWER, TERN_HOUSE, CAR_PARK, AIRPORT_TERMINAL];
    for (const design of tall) {
      const built = assembleBuilding(at(design), 'far');
      expect(built.lifts.length + built.inclines.length, design.id).toBeGreaterThan(0);
    }
  });

  it('records the same lifts and inclines at every tier and every turn', () => {
    for (const design of Object.values(BUILDING_DESIGNS)) {
      if (design.vertical === undefined) continue;
      for (const facing of [0, 1, 2, 3] as const) {
        const [near, ...rest] = TIERS.map((tier) => assembleBuilding(at(design, facing), tier));
        for (const other of rest) {
          expect(other.lifts).toEqual(near?.lifts);
          expect(other.inclines).toEqual(near?.inclines);
        }
      }
    }
  });

  it('takes Tern House lifts from the lobby to every floor, Studio 12A included', () => {
    const built = assembleBuilding(at(TERN_HOUSE), 'near');
    expect(built.lifts).toHaveLength(2);
    for (const shaft of built.lifts) {
      expect(shaft.stops[0]).toMatchObject({ level: 0, y: 0, plate: 'G' });
      const twelve = shaft.stops.find((stop) => stop.level === TERN_HOUSE_STUDIO_FLOOR);
      expect(twelve?.plate).toBe('12');
      expect(twelve?.y).toBeCloseTo(STOREY_HEIGHT.lobby + 11 * STOREY_HEIGHT.residential, 6);
      expect(shaft.car.width).toBe(LIFT.carWidth);
    }
  });

  it('runs a tower lift through its podium, and the penthouse lift to the top', () => {
    const built = assembleBuilding(at(APARTMENT_TOWER), 'far');
    const residents = built.lifts.filter((shaft) => shaft.bank.endsWith(':residents'));
    const penthouse = built.lifts.find((shaft) => shaft.bank.endsWith(':penthouse'));
    expect(residents).toHaveLength(3);
    expect(residents[0]?.stops[0]?.y).toBe(0);
    const topFlat = Math.max(...(residents[0]?.stops ?? []).map((stop) => stop.y));
    const topPent = Math.max(...(penthouse?.stops ?? []).map((stop) => stop.y));
    expect(topPent).toBeGreaterThan(topFlat);
  });

  it('chains each stair flight onto the next, storey after storey', () => {
    const built = assembleBuilding(at(TERN_HOUSE, 1), 'far');
    const flights = built.inclines.filter((incline) => incline.kind === 'stair');
    expect(flights.length).toBe((TERN_HOUSE.volumes[0]?.storeys.length ?? 0) * 2 - 2);
    for (const flight of flights) {
      const run = Math.hypot(flight.to.x - flight.from.x, flight.to.z - flight.from.z);
      const rise = flight.to.y - flight.from.y;
      expect(rise).toBeGreaterThan(0);
      /* Never steeper than the kit's own riser over going. */
      expect(rise / run).toBeLessThanOrEqual(STAIR.riser / STAIR.going + 0.06);
    }
  });

  it('pairs the terminal escalators, one up and one down, at thirty degrees', () => {
    const built = assembleBuilding(at(AIRPORT_TERMINAL), 'near');
    const up = built.inclines.filter((incline) => incline.kind === 'escalator-up');
    const down = built.inclines.filter((incline) => incline.kind === 'escalator-down');
    expect(up).toHaveLength(2);
    expect(down).toHaveLength(2);
    for (const run of up) {
      expect(run.to.y - run.from.y).toBeCloseTo(STOREY_HEIGHT.lobby, 6);
      expect(run.speed).toBe(ESCALATOR.speed);
    }
  });

  it('draws the lift landings only where they can be seen', () => {
    const withLobby = assembleBuilding(at(TERN_HOUSE), 'near');
    const noLobby = assembleBuilding(
      at({ ...TERN_HOUSE, vertical: { lifts: TERN_HOUSE.vertical?.lifts ?? [] } }),
      'near',
    );
    /* The lobby's landing, fit-out and floor: on. Hidden floors behind painted rooms: off. */
    expect(withLobby.parts.boxes.length).toBeGreaterThan(noLobby.parts.boxes.length + 40);
  });
});

describe('tower shells', () => {
  it('builds every Tern House floor round its lift shaft and stair well', () => {
    const built = assembleBuilding(at(TERN_HOUSE, 3), 'far');
    const floors = built.floors.filter((floor) => floor.volume === 'tower');
    expect(floors).toHaveLength(TERN_HOUSE.volumes[0]?.storeys.length ?? 0);
    for (const floor of floors) {
      expect(floor.cores).toHaveLength(2);
      for (const core of floor.cores) {
        expect(core.minX).toBeGreaterThanOrEqual(floor.bounds.minX);
        expect(core.maxX).toBeLessThanOrEqual(floor.bounds.maxX);
        expect(core.minZ).toBeGreaterThanOrEqual(floor.bounds.minZ);
        expect(core.maxZ).toBeLessThanOrEqual(floor.bounds.maxZ);
      }
    }
  });
});

describe('lobby sound zones', () => {
  it('names each lobby for the sound engine, at every tier', () => {
    for (const design of [TERN_HOUSE, TOWER_GLASS, AIRPORT_TERMINAL]) {
      const zones = TIERS.map((tier) => assembleBuilding(at(design, 2), tier).lobbies);
      expect(zones[0]).toHaveLength(1);
      expect(zones[1]).toEqual(zones[0]);
      expect(zones[2]).toEqual(zones[0]);
    }
    const tern = assembleBuilding(at(TERN_HOUSE), 'far').lobbies[0];
    expect(tern?.zone).toBe('tower-lobby');
    expect(tern?.y0).toBe(0);
    expect(tern?.y1).toBe(STOREY_HEIGHT.lobby);
    expect(assembleBuilding(at(AIRPORT_TERMINAL), 'far').lobbies[0]?.y1).toBe(
      STOREY_HEIGHT.lobby * 2,
    );
  });
});
