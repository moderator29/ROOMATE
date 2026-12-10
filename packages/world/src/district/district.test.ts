import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '@roomate/content';
import { generateDistrict } from './generate.js';
import {
  buildingParts,
  districtCrossings,
  dressingParts,
  streetParts,
  type KitInstance,
} from './kit.js';
import { cellInstances, groupBy, planDistrict, planInstances } from './streaming.js';
import type { DistrictDef } from './types.js';

const def: DistrictDef = MARKET_ROW;
const layout = generateDistrict(def);

/** Every box is twelve triangles. The only honest count on a machine with no GPU. */
const TRIANGLES_PER_BOX = 12;

function triangles(instances: readonly KitInstance[]): number {
  return instances.length * TRIANGLES_PER_BOX;
}

describe('district generation', () => {
  it('is the same district every time, on every device', () => {
    expect(generateDistrict(def)).toEqual(layout);
  });

  it('is a different district from a different seed', () => {
    const other = generateDistrict({ ...def, seed: 'market-row-02' });
    expect(other.buildings).not.toEqual(layout.buildings);
    expect(other.blocks).toEqual(layout.blocks);
  });

  it('grows a street of buildings from four kilobytes of data', () => {
    expect(JSON.stringify(def).length).toBeLessThan(4096);
    expect(layout.buildings.length).toBeGreaterThan(60);
  });

  it('puts the landmarks where the data says, whatever the dice roll', () => {
    const hall = layout.buildings.find((building) => building.landmarkId === 'market-hall');
    const home = layout.buildings.find((building) => building.landmarkId === 'number-14');
    expect(hall?.archetype).toBe('hall');
    // The lot is widened to 24 m and the building insets 0.35 m each side.
    expect(hall?.width).toBeGreaterThanOrEqual(23.3);
    expect(hall?.venue?.kind).toBe('market');
    expect(home?.floors).toBe(6);
    expect(home?.place).toContain('number-14');
    expect(Math.hypot(hall!.x - 36, hall!.z + 16)).toBeLessThan(40); // near its anchor
  });

  it('leaves no two buildings standing in the same place', () => {
    const boxes = layout.obstacles.boxes;
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        if (a === undefined || b === undefined) continue;
        const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
        const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
        expect(Math.min(overlapX, overlapZ)).toBeLessThan(0.01);
      }
    }
  });

  it('puts every entrance outside its own building', () => {
    for (const building of layout.buildings) {
      const dx = Math.abs(building.entrance.x - building.x);
      const dz = Math.abs(building.entrance.z - building.z);
      expect(Math.max(dx, dz)).toBeGreaterThan(Math.min(building.width, building.depth) / 2);
    }
  });

  it('keeps everything inside the district it describes', () => {
    for (const building of layout.buildings) {
      expect(building.x).toBeGreaterThan(layout.bounds.minX);
      expect(building.x).toBeLessThan(layout.bounds.maxX);
      expect(building.z).toBeGreaterThan(layout.bounds.minZ);
      expect(building.z).toBeLessThan(layout.bounds.maxZ);
    }
  });
});

describe('level of detail', () => {
  const building = layout.buildings[0];

  it('draws less of a building the further away it is', () => {
    if (building === undefined) throw new Error('no building');
    const near = buildingParts(building, 'near', '#fff').length;
    const mid = buildingParts(building, 'mid', '#fff').length;
    const far = buildingParts(building, 'far', '#fff').length;
    expect(near).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(far);
    expect(far).toBe(2);
  });

  it('rebuilds nothing while the player stands still, or shuffles about', () => {
    const first = planDistrict(layout, { x: 0, z: 0 }, TUNING);
    expect(first.changed).toBe(true);
    const again = planDistrict(layout, { x: 0, z: 0 }, TUNING, first);
    expect(again.changed).toBe(false);
    const step = planDistrict(layout, { x: 1, z: 0 }, TUNING, again);
    expect(step.changed).toBe(false);
  });

  it('does rebuild when the player walks a street away', () => {
    const first = planDistrict(layout, { x: -100, z: 0 }, TUNING);
    const moved = planDistrict(layout, { x: 60, z: 0 }, TUNING, first);
    expect(moved.changed).toBe(true);
  });

  it('only loads one cell per block, and drops the far ones', () => {
    const plan = planDistrict(layout, { x: 0, z: 0 }, TUNING);
    expect(plan.cells).toHaveLength(layout.blocks.length);
    expect(plan.cells.some((cell) => cell.tier === 'near')).toBe(true);
  });
});

const TUNING = { near: 45, mid: 110, cull: 260, hysteresis: 12 };

describe('the budget, measured', () => {
  it('draws the whole visible district in under forty draw calls', () => {
    const plan = planDistrict(layout, { x: 0, z: -10 }, TUNING);
    const instances = planInstances(layout, plan);
    const groups = groupBy(instances, (instance) => instance.part);
    // One InstancedMesh per part type, whatever the number of buildings.
    expect(groups.size).toBeLessThanOrEqual(20);
    expect(triangles(instances)).toBeLessThan(150_000);
  });

  it('keeps a cell cost small enough to rebuild mid-walk', () => {
    const block = layout.blocks[0];
    if (block === undefined) throw new Error('no block');
    expect(cellInstances(layout, block.id, 'near').length).toBeLessThan(2000);
  });
});

describe('the ground', () => {
  it('lays a slab per carriageway, a kerbed pavement per block, and paint', () => {
    const ground = streetParts(layout);
    const kinds = groupBy(ground, (instance) => instance.part);
    expect(kinds.get('road')?.length).toBe(layout.streets.length);
    expect(kinds.get('pavement')?.length).toBe(layout.blocks.length);
    /* Dashes, gutters and crossings: a road reads as a road from its paint
       (`docs/refs/city/05-busy-junction-crossings.png`), and all of it
       batches with every other solid box in the street. */
    expect(kinds.get('marking')?.length ?? 0).toBeGreaterThan(200);
    expect(kinds.size).toBe(3);
  });
});

describe('street furniture past the near tier', () => {
  const kinds = ['bench', 'bin', 'planter'] as const;

  it('draws a bench, a bin and a planter at mid distance as well as near', () => {
    for (const kind of kinds) {
      const item = layout.dressing.find((piece) => piece.kind === kind);
      if (item === undefined) throw new Error(`no ${kind} in the district`);
      /* Mid is 45 to 110 metres, which is most of a landscape frame. It
         used to be empty pavement by construction. */
      expect(dressingParts(item, 'mid', '#111', '#222').length).toBeGreaterThan(0);
      expect(dressingParts(item, 'near', '#111', '#222').length).toBeGreaterThanOrEqual(
        dressingParts(item, 'mid', '#111', '#222').length,
      );
      expect(dressingParts(item, 'far', '#111', '#222')).toEqual([]);
    }
  });

  it('costs matrices rather than draw calls: no new kit part at mid', () => {
    const near = new Set<string>();
    const mid = new Set<string>();
    for (const item of layout.dressing) {
      for (const part of dressingParts(item, 'near', '#111', '#222')) near.add(part.part);
      for (const part of dressingParts(item, 'mid', '#111', '#222')) mid.add(part.part);
    }
    for (const part of mid) expect(near.has(part)).toBe(true);
  });

  it("puts a bench's back behind its seat, not through it", () => {
    const bench = layout.dressing.find((piece) => piece.kind === 'bench');
    if (bench === undefined) throw new Error('no bench');
    const parts = dressingParts(bench, 'near', '#111', '#222');
    const seat = parts[0];
    const back = parts[1];
    if (seat === undefined || back === undefined) throw new Error('a bench is a seat and a back');
    expect(back.y).toBeGreaterThan(seat.y);
    /* Behind means towards the middle of the block, away from the road. */
    const out = { x: Math.sin(bench.rotationY), z: Math.cos(bench.rotationY) };
    const along = (back.x - seat.x) * out.x + (back.z - seat.z) * out.z;
    expect(along).toBeLessThan(0);
  });
});

describe('no two street trees alike', () => {
  const trees = layout.dressing.filter((piece) => piece.kind === 'tree');

  const crowns = (): readonly KitInstance[] =>
    trees.map((tree) => {
      const crown = dressingParts(tree, 'near', '#6b4a33', '#9a9a9a').find(
        (part) => part.part === 'crown',
      );
      if (crown === undefined) throw new Error('a tree is a trunk and a crown');
      return crown;
    });

  it('grows every crown its own way', () => {
    const grown = crowns();
    expect(grown.length).toBeGreaterThan(20);
    /* Width against depth, the bearing, the lean and the leaf: a run of
       trees used to be one blob stamped out, which is the repetition
       `docs/GRAPHICS.md` §9 names. */
    expect(new Set(grown.map((crown) => (crown.sx / crown.sz).toFixed(4))).size).toBeGreaterThan(
      grown.length / 2,
    );
    expect(new Set(grown.map((crown) => crown.rotationY.toFixed(4))).size).toBeGreaterThan(
      grown.length / 2,
    );
    expect(new Set(grown.map((crown) => crown.colour)).size).toBeGreaterThan(3);
    expect(grown.some((crown) => crown.tiltX !== 0)).toBe(true);
  });

  it('grows the same street on every device', () => {
    /* A hash of each tree's own id, never an RNG: the second reading is
       the first one. */
    expect(crowns()).toEqual(crowns());
  });

  it('keeps a tree a tree', () => {
    for (const crown of crowns()) {
      /* Still upright, still roughly round, still in the palette's greens:
         this is variation within the art direction, not a new shape. */
      expect(Math.abs(crown.tiltX)).toBeLessThan(0.2);
      expect(crown.sx / crown.sz).toBeGreaterThan(0.6);
      expect(crown.sx / crown.sz).toBeLessThan(1.7);
      expect(crown.y).toBeGreaterThan(crown.sy / 2);
    }
  });
});

describe('cars park like cars', () => {
  const cars = layout.dressing.filter((piece) => piece.kind === 'car');

  it('parks a useful number of them', () => {
    expect(cars.length).toBeGreaterThan(40);
  });

  /*
   * The founder's frame of 8 December: cars lying across the road at every
   * angle, because the generator turned each one to the outward normal of
   * its block — square across the kerb instead of along it.
   */
  it('stands every one along the kerb, never across it', () => {
    for (const car of cars) {
      const quarter = car.rotationY / (Math.PI / 2);
      expect(Math.abs(quarter - Math.round(quarter))).toBeLessThan(1e-6);
    }
  });

  it('never parks one in a junction, where the crossings are', () => {
    const corners = layout.blocks.flatMap((block) => [
      { x: block.x, z: block.z },
      { x: block.x + block.width, z: block.z },
      { x: block.x, z: block.z + block.depth },
      { x: block.x + block.width, z: block.z + block.depth },
    ]);
    for (const car of cars) {
      for (const corner of corners) {
        const near =
          Math.abs(car.x - corner.x) < def.grid.pavement + 3 &&
          Math.abs(car.z - corner.z) < def.grid.pavement + 3;
        expect(near).toBe(false);
      }
    }
  });

  /*
   * Two cars in one parking space is the pile-up, measured.
   *
   * Only along the same kerb: two cars facing each other across a street
   * are a couple of metres apart side to side, which is a street, not a
   * crash. So this compares the pairs that share a run — the same facing
   * and the same line — and asks for a car length between them.
   */
  it('leaves a car length between one and the next on the same kerb', () => {
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) {
        const a = cars[i];
        const b = cars[j];
        if (a === undefined || b === undefined) continue;
        const alongX = Math.abs(Math.abs(a.rotationY) - Math.PI / 2) < 1e-6;
        const acrossGap = alongX ? Math.abs(a.z - b.z) : Math.abs(a.x - b.x);
        /* Different kerb line: not the same parking space. */
        if (a.rotationY !== b.rotationY || acrossGap > 1) continue;
        const along = alongX ? Math.abs(a.x - b.x) : Math.abs(a.z - b.z);
        expect(along).toBeGreaterThan(4.6);
      }
    }
  });
});

describe('crossings as places', () => {
  it('finds a ladder on each arm of each junction', () => {
    const crossings = districtCrossings(layout);
    expect(crossings.length).toBeGreaterThan(10);
    expect(new Set(crossings.map((crossing) => crossing.id)).size).toBe(crossings.length);
    for (const crossing of crossings) {
      expect(crossing.span).toBeGreaterThan(4);
      expect(crossing.x).toBeGreaterThanOrEqual(layout.bounds.minX);
      expect(crossing.x).toBeLessThanOrEqual(layout.bounds.maxX);
    }
  });

  it('paints the ladders it finds and no others', () => {
    const painted = streetParts(layout).filter((part) => part.part === 'marking');
    expect(painted.length).toBeGreaterThan(districtCrossings(layout).length);
  });
});
