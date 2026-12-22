import { describe, expect, it } from 'vitest';
import {
  ESCALATOR_RUN,
  MALL_BRIDGES,
  MALL_ESCALATORS,
  MALL_FOOTPRINT,
  MALL_LIFTS,
  MALL_LEVELS,
  MALL_UNITS,
  MALL_VOID,
  mallLevelY,
  MALL_FRONT,
  unitContract,
} from './index.js';
import { brandById } from '../brands/index.js';
import { mallTenantById } from './tenants.js';
import { MALL_STOREY } from './tuning.js';
import { FLOOR_SHADOW } from '../city/crowd.js';
import { GALLERIA_DOOR_ID, GALLERIA_INTERIOR, GALLERIA_OFFSET, GALLERIA_PLACE } from './place.js';
import {
  ARRIVAL_CLEAR_M,
  GALLERIA_LEVEL_1_INTERIOR,
  GALLERIA_LEVEL_2_INTERIOR,
  UPPER_ARRIVALS,
} from './upperFloors.js';
import { GALLERIA_LEVEL_1, GALLERIA_LEVEL_2, SEED_PLACES } from '../city/places.js';

describe('Quay Galleria layout', () => {
  it('keeps one mall storey, inside the 5 to 6 m band, on every level', () => {
    expect(MALL_STOREY.height).toBeGreaterThanOrEqual(5);
    expect(MALL_STOREY.height).toBeLessThanOrEqual(6);
    for (let i = 1; i < MALL_LEVELS.length; i += 1) {
      expect((MALL_LEVELS[i]?.y ?? 0) - (MALL_LEVELS[i - 1]?.y ?? 0)).toBeCloseTo(
        MALL_STOREY.height,
        9,
      );
    }
  });

  it('lands every escalator on a floor at both ends, one storey apart', () => {
    for (const escalator of MALL_ESCALATORS) {
      expect(mallLevelY(escalator.to) - mallLevelY(escalator.from)).toBeCloseTo(
        MALL_STOREY.height,
        9,
      );
      const top = escalator.x + escalator.heading * ESCALATOR_RUN;
      const onBridge = (level: string, x: number): boolean =>
        MALL_BRIDGES.some((b) => b.level === level && x >= b.x0 - 0.01 && x <= b.x1 + 0.01);
      expect(onBridge(escalator.to, top)).toBe(true);
      if (escalator.from !== 'g') expect(onBridge(escalator.from, escalator.x)).toBe(true);
    }
  });

  it('pairs every escalator with one running the other way beside it', () => {
    for (const escalator of MALL_ESCALATORS) {
      const partner = MALL_ESCALATORS.find(
        (other) =>
          other.from === escalator.from && other.id !== escalator.id && other.x === escalator.x,
      );
      expect(partner?.direction).not.toBe(escalator.direction);
    }
  });

  it('stands the lifts in the void and serves the car park', () => {
    for (const lift of MALL_LIFTS) {
      expect(lift.x).toBeGreaterThan(MALL_VOID.x0);
      expect(lift.x).toBeLessThan(MALL_VOID.x1);
      expect(lift.stops).toContain('p1');
      expect(lift.stops).toContain('l2');
    }
  });

  it('lays shop units inside the building without overlapping', () => {
    for (const unit of MALL_UNITS) {
      expect(unit.x0).toBeGreaterThanOrEqual(MALL_FOOTPRINT.x0);
      expect(unit.x1).toBeLessThanOrEqual(MALL_FOOTPRINT.x1);
      for (const other of MALL_UNITS) {
        if (other === unit || other.level !== unit.level || other.side !== unit.side) continue;
        expect(unit.x1 <= other.x0 || other.x1 <= unit.x0).toBe(true);
      }
    }
    expect(new Set(MALL_UNITS.map((unit) => unit.id)).size).toBe(MALL_UNITS.length);
  });
});

describe('Glasswharf tenants', () => {
  const forkyard = brandById('forkyard');

  it('lets every unit to a brand that exists and fits the slot, or shutters it', () => {
    for (const unit of MALL_UNITS) {
      if (unit.brandId === null) continue;
      const brand = mallTenantById(unit.brandId);
      expect(brand, unit.id).toBeDefined();
      if (unit.category === 'food-court') expect(forkyard?.tenants).toContain(unit.brandId);
      else expect(brand?.category, unit.id).toBe(unit.category);
    }
  });

  it("puts Forkyard's eight counters on Level 2, each once", () => {
    const counters = MALL_UNITS.filter((unit) => unit.category === 'food-court');
    expect(counters.every((unit) => unit.level === 'l2')).toBe(true);
    expect(new Set(counters.map((unit) => unit.brandId))).toEqual(new Set(forkyard?.tenants));
    expect(counters).toHaveLength(forkyard?.tenants?.length ?? -1);
  });

  it("keeps Lane 11's named tenants on the levels their plan gives them", () => {
    const plan: Readonly<Record<string, string>> = {
      'aisle-nine': 'g',
      fullbar: 'g',
      laceway: 'g',
      copperhold: 'g',
      'mirror-test': 'l1',
      'velvet-hour': 'l1',
      'well-kept': 'l1',
      'short-back': 'l1',
      'quiet-please': 'l2',
    };
    for (const [brandId, level] of Object.entries(plan)) {
      expect(
        MALL_UNITS.some((unit) => unit.brandId === brandId && unit.level === level),
        brandId,
      ).toBe(true);
    }
  });

  it('shutters only a few units', () => {
    const shut = MALL_UNITS.filter((unit) => unit.brandId === null);
    expect(shut.length).toBeGreaterThan(0);
    expect(shut.length / MALL_UNITS.length).toBeLessThan(0.2);
  });

  it('gives every unit a contract with a door inside its front and a sign over the glass', () => {
    for (const unit of MALL_UNITS) {
      const contract = unitContract(unit);
      expect(contract.door.width).toBeLessThan(contract.frontage);
      expect(contract.sign.width).toBeGreaterThan(1);
      expect(contract.sign.y - contract.floorY).toBeGreaterThan(MALL_FRONT.doorHeight);
      expect(contract.sign.y - contract.floorY + contract.sign.height / 2).toBeLessThanOrEqual(
        contract.clearHeight + 1e-9,
      );
      expect(Math.abs(contract.front.nx) + Math.abs(contract.front.nz)).toBe(1);
      expect(contract.depth).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('where a raccoon comes into the Galleria', () => {
  it('is the same spot by the map, by the doors and by the plan', () => {
    const spawn = GALLERIA_INTERIOR.spawnPoints[0];
    const door = GALLERIA_INTERIOR.objects.find((o) => o.id === GALLERIA_DOOR_ID)?.interactAt;
    const place = SEED_PLACES.find((p) => p.id === GALLERIA_PLACE);
    expect(spawn?.x).toBeCloseTo(place?.arrival.x ?? -1);
    expect(spawn?.z).toBeCloseTo(place?.arrival.z ?? -1);
    expect(door?.x).toBeCloseTo(spawn?.x ?? -1);
    expect(((door?.facing ?? 0) + 180) % 360).toBeCloseTo(
      ((place?.arrival.facing ?? 0) * 180) / Math.PI,
    );
  });
});

/* 22 December: Level 1 arrived with the lens inside the escalator's head. */
describe('arriving on the upper floors', () => {
  const floors = [
    { level: 'l1', plan: GALLERIA_LEVEL_1_INTERIOR, place: GALLERIA_LEVEL_1 },
    { level: 'l2', plan: GALLERIA_LEVEL_2_INTERIOR, place: GALLERIA_LEVEL_2 },
  ] as const;

  it.each(floors)('puts him on $level where the place says it does', ({ level, plan, place }) => {
    const arrival = SEED_PLACES.find((seed) => seed.id === place)?.arrival;
    const at = UPPER_ARRIVALS[level];
    expect(plan.spawnPoints[0]).toEqual({
      x: GALLERIA_OFFSET.x + at.x,
      z: GALLERIA_OFFSET.z + at.z,
    });
    expect(arrival?.x).toBeCloseTo(GALLERIA_OFFSET.x + at.x);
    expect(arrival?.z).toBeCloseTo(GALLERIA_OFFSET.z + at.z);
    expect(((arrival?.facing ?? 0) * 180) / Math.PI).toBeCloseTo(at.facing);
  });

  it.each(floors)(
    'leaves the lens open floor behind every arrival on $level',
    ({ level, plan }) => {
      const at = UPPER_ARRIVALS[level];
      const landings = [
        { x: GALLERIA_OFFSET.x + at.x, z: GALLERIA_OFFSET.z + at.z, facing: at.facing },
        ...plan.objects.flatMap((way) => (way.landAt === undefined ? [] : [way.landAt])),
      ];
      expect(landings.length).toBeGreaterThan(2);
      const solids = plan.objects.filter((object) => object.solid === true);
      for (const landing of landings) {
        const turn = (landing.facing * Math.PI) / 180;
        for (let back = -0.5; back <= ARRIVAL_CLEAR_M; back += 0.25) {
          const x = landing.x - Math.sin(turn) * back;
          const z = landing.z - Math.cos(turn) * back;
          /* Well behind him the lens is over his head: what is low does not stop it. */
          const inside = solids.filter(
            (solid) =>
              (back < 1.5 || solid.height > 1) &&
              Math.abs(x - solid.x) < solid.width / 2 + 0.25 &&
              Math.abs(z - solid.z) < solid.depth / 2 + 0.25,
          );
          expect(
            inside.map((solid) => solid.id),
            `${String(back)} m behind ${JSON.stringify(landing)}`,
          ).toEqual([]);
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(plan.width);
          expect(z).toBeGreaterThan(0);
          expect(z).toBeLessThan(plan.depth);
        }
      }
    },
  );
});

describe('the shade under a shopper', () => {
  it('lies on the tiles, under his feet and not over them', () => {
    expect(FLOOR_SHADOW.heightMetres).toBeGreaterThan(0.005);
    expect(FLOOR_SHADOW.heightMetres).toBeLessThan(0.03);
  });
});
