import { describe, expect, it } from 'vitest';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { layoutRoads } from '../road/layout.ts';
import { streetPieces } from '../road/furnish.ts';
import { planFrontage } from './plan.ts';

const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
const doors = MARKET_ROW_LAYOUT.buildings.map((b) => ({ x: b.entrance.x, z: b.entrance.z }));
const hoops = streetPieces(roads, doors).filter((p) => p.kind === 'hoops');
const plan = planFrontage(MARKET_ROW_LAYOUT, hoops);

describe('the frontage on the film streets', () => {
  it('puts out terraces, boards, crates and bikes', () => {
    expect(plan.tables.length).toBeGreaterThanOrEqual(6);
    expect(plan.chairs.length).toBe(plan.tables.length * 2);
    expect(plan.boards.length).toBeGreaterThanOrEqual(6);
    expect(plan.built.filter((b) => b.kind === 'bike').length).toBeGreaterThanOrEqual(4);
    expect(plan.built.some((b) => b.kind === 'crates' || b.kind === 'planters')).toBe(true);
  });

  it('keeps every door clear', () => {
    for (const block of plan.blocks) {
      for (const d of doors) {
        const inside =
          d.x > block.minX - 0.5 &&
          d.x < block.maxX + 0.5 &&
          d.z > block.minZ - 0.5 &&
          d.z < block.maxZ + 0.5;
        expect(inside).toBe(false);
      }
    }
  });

  it('stands nothing inside a building', () => {
    const points = [...plan.tables, ...plan.boards, ...plan.built.filter((b) => b.kind !== 'bike')];
    for (const p of points) {
      for (const b of MARKET_ROW_LAYOUT.obstacles.boxes) {
        const inside =
          p.x > b.minX + 0.05 && p.x < b.maxX - 0.05 && p.z > b.minZ + 0.05 && p.z < b.maxZ - 0.05;
        expect(inside, `${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(false);
      }
    }
  });

  it('is the same every time', () => {
    expect(planFrontage(MARKET_ROW_LAYOUT, hoops)).toEqual(plan);
  });
});
