import { describe, expect, it } from 'vitest';
import {
  MARKET_ROW,
  PLANTING_PALETTES,
  PLANTING_RULES,
  SPECIES,
  SPECIES_IDS,
  isLinear,
  speciesOf,
  type ClimateBand,
  type PlantingSetting,
} from '@roomate/content';
import { generateDistrict } from '../district/generate.js';
import type { Bounds } from '../district/types.js';
import {
  CROWN_TOUCH,
  clearOf,
  crownOf,
  distanceToBounds,
  hasCrown,
  plantObstacles,
  pointsAlong,
} from './keepout.js';
import { districtPlanting, keepoutsOf } from './district.js';
import {
  chooseSpecies,
  grow,
  hedgeAlong,
  plantAlong,
  plantSlot,
  plantersAt,
  poolPlanting,
  roll,
  scatterIn,
  vergeAlong,
} from './rules.js';
import { NO_KEEPOUTS, type Keepouts, type PlantRecord, type PlantingContext } from './types.js';

/**
 * A residential street, laid out the way the duplex reference is: a road
 * along X, a pavement and a front garden each side, two houses on the north
 * side with a door and a driveway each.
 */
const ROAD: Bounds = { minX: -60, maxX: 60, minZ: -3.5, maxZ: 3.5 };
const HOUSE_A: Bounds = { minX: -22, maxX: -8, minZ: 12, maxZ: 22 };
const HOUSE_B: Bounds = { minX: 6, maxX: 20, minZ: 12, maxZ: 22 };
const DRIVE_A: Bounds = { minX: -12, maxX: -8.5, minZ: 3.5, maxZ: 12 };
const DRIVE_B: Bounds = { minX: 16, maxX: 19.5, minZ: 3.5, maxZ: 12 };
const POOL: Bounds = { minX: -4, maxX: 3, minZ: 26, maxZ: 31 };
const DOOR_A = { x: -15, z: 11.5 };
const DOOR_B = { x: 13, z: 11.5 };

const STREET: Keepouts = {
  roads: [ROAD],
  footprints: [HOUSE_A, HOUSE_B, POOL],
  doors: [DOOR_A, DOOR_B],
  openings: [DRIVE_A, DRIVE_B],
};

const context = (
  id: string,
  setting: PlantingSetting,
  band: ClimateBand = 'temperate',
): PlantingContext => ({ id, band, setting, keepouts: STREET });

function inside(point: { x: number; z: number }, box: Bounds): boolean {
  return point.x >= box.minX && point.x <= box.maxX && point.z >= box.minZ && point.z <= box.maxZ;
}

/** The three rules the founder's list comes down to, checked on every record. */
function expectClear(records: readonly PlantRecord[], keepouts: Keepouts): void {
  for (const record of records) {
    const species = speciesOf(record.species);
    const ground = isLinear(species.form) ? pointsAlong(record) : [record];
    if (record.y !== 0) continue;
    for (const point of ground) {
      for (const road of keepouts.roads) {
        expect(inside(point, road), `${record.id} in the road`).toBe(false);
      }
      for (const wall of keepouts.footprints) {
        expect(inside(point, wall), `${record.id} inside a building`).toBe(false);
      }
      for (const opening of keepouts.openings) {
        expect(inside(point, opening), `${record.id} on a driveway`).toBe(false);
      }
      for (const door of keepouts.doors) {
        expect(
          Math.hypot(point.x - door.x, point.z - door.z),
          `${record.id} on a door`,
        ).toBeGreaterThanOrEqual(PLANTING_RULES.doorClear);
      }
    }
    if (hasCrown(record)) {
      const crown = crownOf(record);
      for (const wall of keepouts.footprints) {
        expect(
          distanceToBounds(crown.at, wall),
          `${record.id}'s crown through a wall`,
        ).toBeGreaterThanOrEqual(crown.radius * CROWN_TOUCH - 1e-9);
      }
    }
  }
}

describe('the planting library', () => {
  it('has the four plants the first hand-back promised, and more', () => {
    const forms = new Set(SPECIES_IDS.map((id) => SPECIES[id].form));
    for (const form of ['broadleaf', 'hedge', 'palm', 'conifer', 'grass', 'shrub', 'tropical']) {
      expect(forms.has(form as never), form).toBe(true);
    }
  });

  it('gives every species sane sizes, an LOD ladder and a wind response', () => {
    for (const id of SPECIES_IDS) {
      const s = SPECIES[id];
      expect(s.height[0]).toBeGreaterThan(0);
      expect(s.height[1]).toBeGreaterThanOrEqual(s.height[0]);
      expect(s.spread[1]).toBeGreaterThanOrEqual(s.spread[0]);
      expect(s.lod.near).toBeLessThan(s.lod.mid);
      expect(s.lod.mid).toBeLessThan(s.lod.far);
      expect(s.wind.sway).toBeGreaterThanOrEqual(0);
      expect(s.bands.length).toBeGreaterThan(0);
    }
  });

  it('only lists a species in a band palette it is hardy in', () => {
    for (const band of Object.keys(PLANTING_PALETTES) as ClimateBand[]) {
      for (const list of Object.values(PLANTING_PALETTES[band])) {
        for (const entry of list ?? []) {
          expect(SPECIES[entry.species].bands, `${entry.species} in ${band}`).toContain(band);
        }
      }
    }
  });

  it('never puts a palm in the snowy north, and puts palms on the warm coast', () => {
    for (let i = 0; i < 200; i += 1) {
      const pick = chooseSpecies('snowy-north', 'street', `n${i}`);
      expect(pick === null ? 'none' : SPECIES[pick].form).not.toBe('palm');
    }
    const coast = Array.from({ length: 50 }, (_, i) =>
      chooseSpecies('warm-coast', 'street', `c${i}`),
    );
    expect(coast.some((pick) => pick !== null && SPECIES[pick].form === 'palm')).toBe(true);
  });

  it('rolls the same number for the same key, and spreads them', () => {
    expect(roll('tree-1')).toBe(roll('tree-1'));
    const values = Array.from({ length: 500 }, (_, i) => roll(`k${i}`));
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    expect(mean).toBeGreaterThan(0.4);
    expect(mean).toBeLessThan(0.6);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThan(1);
  });
});

describe('the placement rules keep off roads, doors and buildings', () => {
  it('street trees along a kerb', () => {
    const trees = plantAlong(context('kerb-n', 'street'), { x: -55, z: 5 }, { x: 55, z: 5 });
    expect(trees.length).toBeGreaterThan(6);
    expectClear(trees, STREET);
    /* Two driveways cross this kerb: no tree stands on either. */
    expect(trees.some((t) => inside(t, DRIVE_A) || inside(t, DRIVE_B))).toBe(false);
  });

  it('a street tree drawn straight across the road is refused', () => {
    const trees = plantAlong(
      context('across', 'street'),
      { x: 0, z: -3 },
      { x: 0, z: 3 },
      {
        spacing: 1,
      },
    );
    expect(trees).toEqual([]);
  });

  it('a hedge breaks for the driveway and the front door', () => {
    const hedge = hedgeAlong(context('front', 'front-garden'), { x: -40, z: 9 }, { x: 40, z: 9 });
    expect(hedge.length).toBeGreaterThan(20);
    expectClear(hedge, STREET);
    const covered = (x: number): boolean =>
      hedge.some((m) => Math.abs(m.x - x) <= (m.length ?? 0) / 2);
    expect(covered(-10), 'driveway A').toBe(false);
    expect(covered(17.5), 'driveway B').toBe(false);
    expect(covered(-30), 'open frontage').toBe(true);
  });

  it('hedge modules join end to end along the run', () => {
    const hedge = hedgeAlong(context('run', 'front-garden'), { x: 30, z: 40 }, { x: 50, z: 40 });
    const total = hedge.reduce((sum, m) => sum + (m.length ?? 0), 0);
    expect(total).toBeCloseTo(20, 5);
  });

  it('beds and verges scatter without touching each other or the keepouts', () => {
    const verge = vergeAlong(context('verge', 'verge'), { x: -50, z: 6.6 }, { x: 50, z: 6.6 }, 1.4);
    expect(verge.length).toBeGreaterThan(40);
    expectClear(verge, STREET);
    const bed = scatterIn(
      context('garden', 'front-garden'),
      { minX: -30, maxX: 30, minZ: 8, maxZ: 25 },
      {
        density: 0.02,
        minGap: 3,
      },
    );
    expectClear(bed, STREET);
    for (const a of bed) {
      for (const b of bed) {
        if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('a garden tree beside a wall is fitted, never put through it', () => {
    const trees = scatterIn(
      context('tight', 'front-garden'),
      { minX: -23, maxX: 21, minZ: 9, maxZ: 25 },
      { density: 0.05, minGap: 2.5, forms: ['broadleaf', 'conifer'] },
    );
    expect(trees.length).toBeGreaterThan(0);
    expectClear(trees, STREET);
  });

  it('pool planting stays out of the water and off the coping', () => {
    const planting = poolPlanting(context('pool', 'pool', 'warm-coast'), POOL, [
      'minX',
      'maxX',
      'maxZ',
    ]);
    expect(planting.length).toBeGreaterThan(5);
    expect(planting.some((p) => SPECIES[p.species].form === 'palm')).toBe(true);
    for (const plant of planting) {
      expect(distanceToBounds(plant, POOL), plant.id).toBeGreaterThanOrEqual(1);
    }
    expectClear(planting, STREET);
  });

  it('roof and balcony planters stand up at their storey, in a container', () => {
    const terrace = plantersAt(context('roof', 'roof-terrace'), [
      { x: -20, z: 14, y: 6.2 },
      { x: -10, z: 14, y: 6.2 },
    ]);
    expect(terrace).toHaveLength(2);
    for (const planter of terrace) {
      expect(planter.y).toBe(6.2);
      expect(planter.container).toBe('planter');
      expect(planter.soil).toBeGreaterThan(0);
    }
  });

  it('clearOf refuses a trunk on a door step', () => {
    const tree = plantAlong(
      context('door', 'street'),
      { x: -20, z: 11 },
      { x: -10, z: 11 },
      {
        spacing: 0.5,
      },
    );
    for (const t of tree) expect(Math.hypot(t.x - DOOR_A.x, t.z - DOOR_A.z)).toBeGreaterThan(2);
  });

  it('every rule is deterministic', () => {
    const a = plantAlong(context('same', 'street'), { x: -55, z: -6 }, { x: 55, z: -6 });
    const b = plantAlong(context('same', 'street'), { x: -55, z: -6 }, { x: 55, z: -6 });
    expect(a).toEqual(b);
  });
});

describe('Market Row, planted', () => {
  const layout = generateDistrict(MARKET_ROW);
  const keepouts = keepoutsOf(layout);
  const planting = districtPlanting(layout, 'temperate');

  it("keeps the layout's street trees and grows them as library species", () => {
    /* The kerb's trees, not the courtyard's: most courtyards are the backs
       of buildings, and a tree that cannot fit there is not planted. */
    const rolled = layout.dressing.filter((d) => d.kind === 'tree' && !d.id.includes('yard'));
    const trees = planting.plants.filter((p) => p.container === 'pit');
    expect(trees.length).toBeGreaterThan(rolled.length * 0.6);
    expect(new Set(trees.map((t) => t.species)).size).toBeGreaterThan(1);
  });

  /* Checks every plant against every keepout: slow on a loaded machine. */
  it(
    'plants nothing in a carriageway, on a door, or inside a building',
    { timeout: 30_000 },
    () => {
      expectClear(planting.plants, keepouts);
    },
  );

  it('has hedges, and the planters carry something growing in them', () => {
    expect(planting.plants.some((p) => SPECIES[p.species].form === 'hedge')).toBe(true);
    const planters = planting.plants.filter((p) => p.container === 'planter');
    expect(planters.length).toBeGreaterThan(0);
    for (const p of planters) expect(p.soil).toBeGreaterThan(0.3);
  });

  it('is the same on every device', () => {
    expect(districtPlanting(generateDistrict(MARKET_ROW), 'temperate')).toEqual(planting);
  });
});

describe('the keepouts of a district', () => {
  it('turn each street into its carriageway, inside the kerbs', () => {
    const layout = generateDistrict(MARKET_ROW);
    const keepouts = keepoutsOf(layout);
    const street = layout.streets[0];
    const road = keepouts.roads[0];
    if (street === undefined || road === undefined) throw new Error('A district has streets.');
    const across = street.axis === 'x' ? road.maxZ - road.minZ : road.maxX - road.minX;
    expect(across).toBeCloseTo(street.width - 2 * layout.def.grid.pavement, 5);
    expect(keepouts.footprints.length).toBe(layout.buildings.length);
    expect(keepouts.doors.length).toBe(layout.buildings.length);
  });

  it('clearOf agrees a point in the road is not clear', () => {
    const layout = generateDistrict(MARKET_ROW);
    const keepouts = keepoutsOf(layout);
    const road = keepouts.roads[0];
    if (road === undefined) throw new Error('A district has streets.');
    const record: PlantRecord = {
      id: 'stray',
      species: 'street-plane',
      x: (road.minX + road.maxX) / 2,
      z: (road.minZ + road.maxZ) / 2,
      y: 0,
      rotationY: 0,
      height: 8,
      spread: 5,
      lean: 0,
      leanToward: 0,
      tint: 0,
    };
    expect(clearOf(record, keepouts)).toBe(false);
  });
});

describe('plantSlot, the one call for a slot', () => {
  it('fills a tree pit with one tree in a pit, clear of the keepouts', () => {
    const { plants } = plantSlot(
      'tree-pit',
      { id: 'pit', x: -30, z: 5, width: 1.3, depth: 1.3 },
      'temperate',
      STREET,
    );
    expect(plants).toHaveLength(1);
    expect(plants[0]?.container).toBe('pit');
    expectClear(plants, STREET);
  });

  it('refuses a tree pit in the middle of the road', () => {
    expect(
      plantSlot('tree-pit', { id: 'bad', x: 0, z: 0, width: 1.3, depth: 1.3 }, 'temperate', STREET)
        .plants,
    ).toEqual([]);
  });

  it('plants a big planter with a feature and an underplanting, on its soil', () => {
    const { plants } = plantSlot(
      'planter',
      { id: 'big', x: 40, z: 40, width: 3, depth: 1.2, y: 9 },
      'warm-coast',
    );
    expect(plants.length).toBeGreaterThan(2);
    for (const p of plants) {
      expect(p.y).toBe(9);
      expect(p.soil).toBeGreaterThan(0);
    }
  });

  it('lays a roof park: a lawn at roof level, trees in deep planters, a planted edge', () => {
    const { plants, lawns } = plantSlot(
      'roof-park',
      { id: 'roof', x: 0, z: 60, width: 14, depth: 10, y: 21 },
      'temperate',
    );
    expect(lawns).toHaveLength(1);
    expect(lawns[0]?.y).toBe(21);
    expect(
      plants.filter((p) => hasCrown(p) || SPECIES[p.species].form === 'tropical').length,
    ).toBeGreaterThan(0);
    expect(plants.every((p) => p.y === 21 && (p.soil ?? 0) > 0)).toBe(true);
    /* Each planted edge is one long planter, drawn once. */
    expect(plants.filter((p) => p.planterBox !== undefined)).toHaveLength(2);
  });

  it('runs a green wall along the slot', () => {
    const { plants } = plantSlot(
      'green-wall',
      { id: 'wall', x: 0, z: 50, width: 6, depth: 0.3, y: 0 },
      'temperate',
    );
    expect(plants.every((p) => p.species === 'ivy-wall')).toBe(true);
    expect(plants.reduce((sum, p) => sum + (p.length ?? 0), 0)).toBeCloseTo(6, 5);
  });

  it('beds never put a tree where only low planting belongs', () => {
    const { plants } = plantSlot(
      'bed',
      { id: 'bed', x: 0, z: 70, width: 4, depth: 2 },
      'temperate',
    );
    expect(plants.length).toBeGreaterThan(4);
    expect(plants.some((p) => hasCrown(p))).toBe(false);
  });
});

describe('planting on a roof keeps the lift lobby clear', () => {
  it('refuses a roof planter on the lobby apron and beside the lift door', () => {
    const roof: Keepouts = {
      roads: [],
      footprints: [],
      doors: [{ x: 0, z: 0 }],
      openings: [{ minX: -2, maxX: 2, minZ: 0, maxZ: 3 }],
    };
    const planters = plantersAt(
      { id: 'roof', band: 'temperate', setting: 'roof-terrace', keepouts: roof },
      [
        { x: 0, z: 1.5, y: 40 },
        { x: 1, z: -1, y: 40 },
        { x: 8, z: 6, y: 40 },
      ],
    );
    expect(planters.map((p) => p.id)).toEqual(['roof-2']);
  });
});

describe("neat streets: planting keeps the road kit's even rhythm", () => {
  const open: Keepouts = { roads: [], footprints: [], doors: [], openings: [] };
  const gaps = (records: readonly PlantRecord[]): number[] =>
    records
      .slice(1)
      .map((r, i) => Math.hypot(r.x - (records[i]?.x ?? 0), r.z - (records[i]?.z ?? 0)));

  it('spaces street and residential trees exactly evenly, without jitter', () => {
    for (const setting of ['street', 'residential', 'median'] as const) {
      const trees = plantAlong(
        { id: `even-${setting}`, band: 'temperate', setting, keepouts: open },
        { x: 0, z: 0 },
        { x: 90, z: 0 },
      );
      expect(trees.length).toBeGreaterThan(5);
      for (const gap of gaps(trees)) expect(gap).toBeCloseTo(PLANTING_RULES.streetTreeSpacing, 6);
      for (const t of trees) expect(t.z).toBe(0);
    }
  });

  it('a street verge is a regular border: no gaps rolled in, rows on a grid', () => {
    const verge = vergeAlong(
      { id: 'tidy', band: 'temperate', setting: 'verge', keepouts: open },
      { x: 0, z: 0 },
      { x: 30, z: 0 },
      1.4,
    );
    const step = PLANTING_RULES.bedMinGap * 1.25;
    const rows = new Set(verge.map((p) => p.z.toFixed(6)));
    expect(rows.size).toBeLessThanOrEqual(Math.floor(1.4 / step));
    for (const p of verge) {
      const phase = (p.x / step) % 0.5;
      expect(Math.min(phase, 0.5 - phase)).toBeLessThan(1e-6);
    }
  });

  it('parks still scatter naturally', () => {
    const park = plantAlong(
      { id: 'avenue', band: 'temperate', setting: 'park', keepouts: open },
      { x: 0, z: 0 },
      { x: 90, z: 0 },
    );
    expect(new Set(gaps(park).map((g) => g.toFixed(3))).size).toBeGreaterThan(1);
  });
});

describe('blossom is an accent', () => {
  it('lets at most one flowering tree in six stand in a street run', () => {
    const open: Keepouts = { roads: [], footprints: [], doors: [], openings: [] };
    const trees = plantAlong(
      { id: 'accent', band: 'temperate', setting: 'residential', keepouts: open },
      { x: 0, z: 0 },
      { x: 300, z: 0 },
    );
    const flowering = trees.filter((t) => SPECIES[t.species].flower !== undefined).length;
    expect(flowering).toBeLessThanOrEqual(Math.ceil(trees.length / 6));
  });
});

describe('plants in containers stay in proportion', () => {
  it('never lets a low plant spill wider than its planter or pot', () => {
    const open: Keepouts = { roads: [], footprints: [], doors: [], openings: [] };
    const points = Array.from({ length: 40 }, (_, i) => ({ x: i * 3, z: 0, y: 4 }));
    for (const container of ['planter', 'pot'] as const) {
      const planted = plantersAt(
        { id: `c-${container}`, band: 'warm-coast', setting: 'roof-terrace', keepouts: open },
        points,
        { container },
      );
      for (const p of planted) {
        if (hasCrown(p)) continue;
        expect(p.spread, p.species).toBeLessThanOrEqual(container === 'pot' ? 0.85 : 1.25);
      }
    }
  });
});

describe('planting blocks the player', () => {
  it('blocks at the trunk, along a hedge and at a planter, not under the crown or at a grass tuft', () => {
    const tree = grow('ob-tree', 'street-plane', { x: 0, z: 0 });
    const hedge = hedgeAlong(
      { id: 'ob-hedge', band: 'temperate', setting: 'front-garden', keepouts: NO_KEEPOUTS },
      { x: 10, z: 0 },
      { x: 20, z: 0 },
    );
    const tuft = grow('ob-grass', 'feather-grass', { x: 30, z: 0 });
    const tub = grow('ob-tub', 'round-box', { x: 40, z: 0 }, { container: 'planter', soil: 0.6 });
    const roof = grow('ob-roof', 'young-birch', { x: 50, z: 0, y: 12 });
    const boxes = plantObstacles([tree, ...hedge, tuft, tub, roof]);
    const blocks = (x: number, z: number): boolean =>
      boxes.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
    expect(blocks(0, 0)).toBe(true);
    expect(blocks(1.5, 0)).toBe(false);
    expect(blocks(15, 0)).toBe(true);
    expect(blocks(30, 0)).toBe(false);
    expect(blocks(40, 0)).toBe(true);
    expect(blocks(50, 0)).toBe(false);
  });
});

describe('a long planter is full, and trails over its rim', () => {
  it('fills a 3 m deck planter with rows and tips the edge rows outward', () => {
    const { plants } = plantSlot(
      'planter',
      { id: 'deck', x: 0, z: 0, y: 40, width: 3, depth: 1 },
      'temperate',
    );
    expect(plants.length).toBeGreaterThan(12);
    const trailing = plants.filter((p) => p.lean === 0.5);
    expect(trailing.length).toBeGreaterThan(6);
    for (const p of trailing) {
      /* Away from the middle: an edge row on +z leans to +z (bearing 0). */
      const outward = Math.cos(p.leanToward) * Math.sign(p.z);
      expect(outward).toBeGreaterThan(0.9);
    }
  });
});

describe('Fairlight Square grows library trees', () => {
  it('plants a park species at every hand-laid tree point, on the raised paving', () => {
    const layout = generateDistrict(MARKET_ROW);
    const trees = districtPlanting(layout, 'temperate').plants.filter((p) =>
      p.id.includes('park-tree'),
    );
    expect(trees.length).toBe(5);
    for (const t of trees) {
      expect(['broadleaf', 'conifer']).toContain(SPECIES[t.species].form);
      expect(t.y).toBeGreaterThan(0);
    }
    expect(plantObstacles(trees)).toHaveLength(5);
  });
});
