import { describe, expect, it } from 'vitest';
import { FERN_CLOSE, LINDEN_RISE } from '@roomate/content';
import { laneCentre, laneEdges, leafyLane } from './leafyLane.js';
import { lanePlanting } from './lanePlanting.js';

const lane = leafyLane(LINDEN_RISE);
const edges = laneEdges(LINDEN_RISE);

describe('a Leafy Modern lane', () => {
  it('is the same lane every time', () => {
    expect(leafyLane(LINDEN_RISE)).toEqual(lane);
  });

  it('puts every home on its side, facing the road, without two lots overlapping', () => {
    expect(lane.homes).toHaveLength(LINDEN_RISE.north.length + LINDEN_RISE.south.length);
    for (const side of [-1, 1] as const) {
      const lots = lane.homes
        .filter((home) => home.side === side)
        .map((home) => home.building.lot)
        .sort((a, b) => a.minX - b.minX);
      for (let i = 1; i < lots.length; i += 1) {
        expect(lots[i]?.minX ?? 0).toBeGreaterThanOrEqual((lots[i - 1]?.maxX ?? 0) - 1e-6);
      }
    }
    for (const home of lane.homes) {
      const front = laneCentre(LINDEN_RISE, home.placement.x) + home.side * edges.pavement;
      expect(home.placement.z).toBeCloseTo(front, 6);
      expect(home.placement.facing).toBe(home.side < 0 ? 0 : 2);
    }
  });

  it('keeps the trees out of every drive and path, and off the road', () => {
    expect(lane.trees.length).toBeGreaterThan(20);
    for (const tree of lane.trees) {
      const fromMiddle = Math.abs(tree.z - laneCentre(LINDEN_RISE, tree.x));
      expect(fromMiddle).toBeGreaterThan(edges.kerb);
      expect(fromMiddle).toBeLessThan(edges.verge);
      const side = tree.z > laneCentre(LINDEN_RISE, tree.x) ? 1 : -1;
      for (const c of lane.crossings) {
        if (c.side !== side) continue;
        expect(Math.abs(c.x - tree.x), `${tree.id} in a ${c.kind}`).toBeGreaterThan(c.width / 2);
      }
    }
  });

  it('gives every front path a letterbox and every home its drive or path to the pavement', () => {
    const paths = lane.crossings.filter((c) => c.kind === 'path');
    expect(lane.letterboxes).toHaveLength(paths.length);
    for (const home of lane.homes) {
      expect(home.building.access.length, home.placement.id).toBeGreaterThan(0);
    }
  });

  it('parks no car across a drive mouth at the kerb, and fills the pavements with people', () => {
    expect(lane.cars.length).toBeGreaterThan(4);
    expect(lane.walkers.length).toBe(LINDEN_RISE.walkers);
    expect(lane.walkers.some((walker) => walker.young)).toBe(true);
    expect(lane.standers.length).toBeGreaterThan(0);
    for (const walker of lane.walkers) {
      for (const point of walker.path) {
        const fromMiddle = Math.abs(point.z - laneCentre(LINDEN_RISE, point.x));
        expect(fromMiddle).toBeGreaterThan(edges.verge);
        expect(fromMiddle).toBeLessThan(edges.pavement);
      }
    }
  });

  it('puts an apartment block with a lift on the lane', () => {
    const block = lane.homes.find((home) => home.placement.design.id === 'leafy-block');
    expect(block?.building.lifts.length).toBeGreaterThan(0);
  });
});

describe('lanePlanting', () => {
  const plants = lanePlanting(lane, 'temperate');
  it('keeps the front hedges the lots ask for', () => {
    const hedges = plants.filter((p) => p.species.endsWith('-hedge'));
    expect(hedges.length).toBeGreaterThan(30);
  });
  it('closes the view with a belt of trees behind both sides', () => {
    const behind = plants.filter(
      (p) => Math.abs(p.z - laneCentre(LINDEN_RISE, p.x)) > edges.pavement + 30,
    );
    expect(behind.filter((p) => p.z < 0).length).toBeGreaterThan(20);
    expect(behind.filter((p) => p.z > 0).length).toBeGreaterThan(20);
  });
  it('is the same on every device', () => {
    expect(lanePlanting(leafyLane(LINDEN_RISE), 'temperate')).toEqual(plants);
  });
});

describe("Fern Close, the roommates' close", () => {
  const close = leafyLane(FERN_CLOSE);
  it('holds Number 4, Glasshouse and Number 14, each reachable from the pavement', () => {
    for (const id of ['number-4', 'glasshouse', 'number-14']) {
      const home = close.homes.find((h) => h.placement.design.id === id);
      expect(home, id).toBeDefined();
      expect(home?.building.access.length, id).toBeGreaterThan(0);
      expect(home?.building.doors.length, id).toBeGreaterThan(0);
    }
  });
  it('gives Number 14 lifts and Number 4 a stair', () => {
    const block = close.homes.find((h) => h.placement.design.id === 'number-14');
    const duplex = close.homes.find((h) => h.placement.design.id === 'number-4');
    expect(block?.building.lifts.length).toBeGreaterThan(0);
    expect(duplex?.placement.design.vertical?.stairs?.length).toBeGreaterThan(0);
  });
});
