import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_THRESHOLD,
  EXAMPLE_THRESHOLD_ROOM,
  MOVEMENT,
  thresholdOnWall,
  type ThresholdDef,
} from '@roomate/content';
import { moveWithCollision, type Obstacles, type Position } from '../world/collision.js';
import {
  terraceBounds,
  thresholdGeometry,
  thresholdObstacles,
  thresholdPlanterSlots,
  thresholdProblems,
  thresholdWallOpening,
  withThresholds,
} from './threshold.js';

const room = EXAMPLE_THRESHOLD_ROOM;

/** The room as the sim sees it once the wall has its hole: four walls, the south one split. */
function roomObstacles(def: ThresholdDef): Obstacles {
  const t = 0.1;
  const base: Obstacles = {
    boxes: [
      { minX: 0, maxX: room.width, minZ: -t, maxZ: t },
      { minX: -t, maxX: t, minZ: 0, maxZ: room.depth },
      { minX: room.width - t, maxX: room.width + t, minZ: 0, maxZ: room.depth },
      /* The south wall either side of the glass. */
      { minX: 0, maxX: def.from[0], minZ: room.depth - t, maxZ: room.depth + t },
      { minX: def.to[0], maxX: room.width, minZ: room.depth - t, maxZ: room.depth + t },
    ],
    arena: { minX: 0, maxX: room.width, minZ: 0, maxZ: room.depth },
  };
  return withThresholds(base, [def]);
}

/** Walks in a straight line in small steps, as the game moves a raccoon. */
function walk(from: Position, to: Position, obstacles: Obstacles): Position {
  let at = from;
  const steps = 400;
  for (let i = 0; i < steps; i += 1) {
    const dx = to.x - at.x;
    const dz = to.z - at.z;
    const left = Math.hypot(dx, dz);
    if (left < 0.02) break;
    const stride = Math.min(0.05, left);
    at = moveWithCollision(
      at,
      (dx / left) * stride,
      (dz / left) * stride,
      MOVEMENT.radius,
      obstacles,
    );
  }
  return at;
}

describe('the glass threshold', () => {
  it('is sound as written', () => {
    expect(thresholdProblems(EXAMPLE_THRESHOLD)).toEqual([]);
  });

  it('lets a raccoon walk from the sofa through the open glass to the rail, and back', () => {
    const obstacles = roomObstacles(EXAMPLE_THRESHOLD);
    const terrace = terraceBounds(EXAMPLE_THRESHOLD);
    if (terrace === null) throw new Error('no terrace');
    const sofa = { x: room.sofa.x, z: room.sofa.z + 0.8 };
    const rail = { x: room.sofa.x, z: terrace.maxZ - 0.1 };
    const out = walk(sofa, rail, obstacles);
    /* He reaches the rail and is stopped by it: on the terrace, a body's width short of the edge. */
    expect(out.z).toBeGreaterThan(room.depth + 1.5);
    expect(out.z).toBeLessThan(terrace.maxZ);
    const back = walk(out, sofa, obstacles);
    expect(Math.hypot(back.x - sofa.x, back.z - sofa.z)).toBeLessThan(0.05);
  });

  it('blocks at a closed pane', () => {
    const obstacles = roomObstacles(EXAMPLE_THRESHOLD);
    const closed = thresholdGeometry(EXAMPLE_THRESHOLD).panes.find((pane) => !pane.open);
    if (closed === undefined) throw new Error('no closed pane');
    const stopped = walk({ x: closed.x, z: 3 }, { x: closed.x, z: room.depth + 2 }, obstacles);
    expect(stopped.z).toBeLessThan(room.depth);
  });

  it('blocks everywhere when every pane is shut', () => {
    const shut: ThresholdDef = { ...EXAMPLE_THRESHOLD, open: [] };
    const obstacles = roomObstacles(shut);
    for (const pane of thresholdGeometry(shut).panes) {
      const stopped = walk({ x: pane.x, z: 3 }, { x: pane.x, z: room.depth + 2 }, obstacles);
      expect(stopped.z).toBeLessThan(room.depth);
    }
  });

  it('keeps him on the terrace: no walking off the side or past the rail', () => {
    const obstacles = roomObstacles(EXAMPLE_THRESHOLD);
    const terrace = terraceBounds(EXAMPLE_THRESHOLD);
    if (terrace === null) throw new Error('no terrace');
    const on = { x: 3.5, z: room.depth + 1.3 };
    expect(walk(on, { x: -3, z: on.z }, obstacles).x).toBeGreaterThan(terrace.minX);
    expect(walk(on, { x: 12, z: on.z }, obstacles).x).toBeLessThan(terrace.maxX);
    expect(walk(on, { x: on.x, z: 20 }, obstacles).z).toBeLessThan(terrace.maxZ);
  });

  it('tells the wall where its hole goes', () => {
    expect(thresholdWallOpening(EXAMPLE_THRESHOLD, [0, 5])).toEqual({ at: 3.5, width: 5 });
  });

  it('carries a planter slot down each side of the terrace', () => {
    const slots = thresholdPlanterSlots(EXAMPLE_THRESHOLD, 0);
    expect(slots).toHaveLength(2);
    const terrace = terraceBounds(EXAMPLE_THRESHOLD);
    if (terrace === null) throw new Error('no terrace');
    for (const slot of slots) {
      expect(slot.z).toBeGreaterThan(terrace.minZ);
      expect(slot.z).toBeLessThan(terrace.maxZ);
      expect(slot.x).toBeGreaterThan(terrace.minX);
      expect(slot.x).toBeLessThan(terrace.maxX);
    }
  });

  it('works on a wall that runs the other way, with french doors', () => {
    const east = thresholdOnWall('east-doors', [7, 1.5], [7, 3.3], 1, { style: 'french' });
    expect(thresholdProblems(east)).toEqual([]);
    expect(thresholdGeometry(east).out[0]).toBeCloseTo(1, 6);
    expect(thresholdObstacles(east).length).toBe(3);
  });

  it('refuses an opening too narrow to use, and a pane that is not there', () => {
    const narrow = thresholdOnWall('narrow', [0, 0], [2, 0], 1, { panes: 4, open: [0] });
    expect(thresholdProblems(narrow).join(' ')).toContain('too narrow');
    const wrong = thresholdOnWall('wrong', [0, 0], [4, 0], 1, { panes: 4, open: [7] });
    expect(thresholdProblems(wrong).join(' ')).toContain('does not have');
  });
});
