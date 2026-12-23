import { describe, expect, it } from 'vitest';
import { FLAT_3B, MOVEMENT } from '@roomate/content';
import { stepMovement, type MoverState } from './movement.js';
import type { Obstacles } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import { isWalkable } from '../world/collision.js';

const obstacles = buildObstacles(FLAT_3B);
const open: Obstacles = { boxes: [], arena: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 } };
const still = (x: number, z: number): MoverState => ({ x, z, facing: 0, speed: 0 });
const DT = 1 / 60;

function run(
  start: MoverState,
  input: Parameters<typeof stepMovement>[1],
  steps: number,
  obs = open,
) {
  let s = start;
  for (let i = 0; i < steps; i += 1) s = stepMovement(s, input, DT, obs);
  return s;
}

describe('movement', () => {
  it('stays still with no input', () => {
    const after = run(still(5, 5), { x: 0, z: 0, run: false }, 30);
    expect(after.x).toBeCloseTo(5, 6);
    expect(after.z).toBeCloseTo(5, 6);
    expect(after.speed).toBe(0);
  });

  it('accelerates to walk speed and no further', () => {
    const after = run(still(50, 50), { x: 0, z: 1, run: false }, 120);
    expect(after.speed).toBeCloseTo(MOVEMENT.walkSpeed, 3);
  });

  it('reaches run speed when running', () => {
    const after = run(still(50, 50), { x: 0, z: 1, run: true }, 120);
    expect(after.speed).toBeCloseTo(MOVEMENT.runSpeed, 3);
  });

  it('leaves the run decision to the input source, not to raw tilt', () => {
    // A keyboard sends full tilt for a plain W. It must walk, not sprint.
    const walking = run(still(50, 50), { x: 0, z: 1, run: false }, 120);
    expect(walking.speed).toBeCloseTo(MOVEMENT.walkSpeed, 3);
  });

  it('walks at part speed on a part tilt', () => {
    const after = run(still(50, 50), { x: 0, z: 0.5, run: false }, 120);
    expect(after.speed).toBeCloseTo(MOVEMENT.walkSpeed * 0.5, 3);
  });

  it('comes to a stop when the stick is released', () => {
    const moving = run(still(50, 50), { x: 0, z: 1, run: true }, 120);
    const stopped = run(moving, { x: 0, z: 0, run: false }, 60);
    expect(stopped.speed).toBe(0);
  });

  it('glides to a halt instead of freezing on the spot', () => {
    // Letting go used to stop the raccoon dead while `speed` ran down on its
    // own, so the walk clip played over a body going nowhere: skating. The
    // stop is short — about a tenth of a metre — and it is a stop, not a
    // slide, so both ends are pinned here.
    const moving = run(still(50, 50), { x: 0, z: 1, run: true }, 120);
    const stopped = run(moving, { x: 0, z: 0, run: false }, 60);
    const glided = stopped.z - moving.z;
    expect(glided).toBeGreaterThan(0.05);
    expect(glided).toBeLessThan(0.5);
  });

  it('travels the way it is facing, so the body leads the move', () => {
    // One step from standing, asked to go due east while facing north: the
    // turn has barely begun, so almost none of that step may be eastward.
    const one = stepMovement(still(50, 50), { x: 1, z: 0, run: false }, DT, open);
    expect(Math.abs(one.x - 50)).toBeLessThan(Math.abs(one.z - 50));
    // And once he has turned, he goes east: the quarter-second of turning
    // leaves a small arc behind him, and nothing more.
    const settled = run(still(50, 50), { x: 1, z: 0, run: false }, 120);
    expect(settled.x).toBeGreaterThan(50.5);
    expect(Math.abs(settled.z - 50)).toBeLessThan((settled.x - 50) * 0.1);
  });

  it('never exceeds run speed however hard the client pushes', () => {
    // A hand-written client sending an oversized stick must gain nothing.
    const after = run(still(50, 50), { x: 0, z: 99, run: true }, 120);
    expect(after.speed).toBeLessThanOrEqual(MOVEMENT.runSpeed + 1e-9);
  });

  it('does not let a diagonal travel faster than a straight line', () => {
    const straight = run(still(50, 50), { x: 0, z: 1, run: true }, 120);
    const diagonal = run(still(50, 50), { x: 1, z: 1, run: true }, 120);
    expect(diagonal.speed).toBeLessThanOrEqual(straight.speed + 1e-9);
  });

  it('turns to face the way it is going', () => {
    const after = run(still(50, 50), { x: 1, z: 0, run: false }, 120);
    expect(after.facing).toBeCloseTo(Math.PI / 2, 2);
  });

  it('turns no faster than the limit', () => {
    const facingNorth: MoverState = { x: 50, z: 50, facing: 0, speed: 0 };
    const one = stepMovement(facingNorth, { x: 0, z: -1, run: false }, DT, open);
    const maxTurn = ((MOVEMENT.turnRateDegPerSec * Math.PI) / 180) * DT;
    expect(Math.abs(one.facing)).toBeLessThanOrEqual(maxTurn + 1e-9);
  });

  it('gives the same result for the same input, every time', () => {
    const a = run(still(50, 50), { x: 0.3, z: 0.8, run: false }, 200);
    const b = run(still(50, 50), { x: 0.3, z: 0.8, run: false }, 200);
    expect(a).toEqual(b);
  });
});

describe('movement in Flat 3B', () => {
  it('cannot walk out through the north wall', () => {
    const after = run(still(5, 0.6), { x: 0, z: -1, run: true }, 300, obstacles);
    expect(after.z).toBeGreaterThan(0);
    expect(isWalkable(after.x, after.z, MOVEMENT.radius, obstacles)).toBe(true);
  });

  it('cannot walk out through the west wall', () => {
    const after = run(still(0.6, 3), { x: -1, z: 0, run: true }, 300, obstacles);
    expect(after.x).toBeGreaterThan(0);
  });

  it('cannot walk out through the south or east edges', () => {
    const south = run(still(5, 8.5), { x: 0, z: 1, run: true }, 300, obstacles);
    expect(south.z).toBeLessThan(FLAT_3B.depth);
    const east = run(still(11.4, 3), { x: 1, z: 0, run: true }, 300, obstacles);
    expect(east.x).toBeLessThan(FLAT_3B.width);
  });

  it('cannot walk through the fridge', () => {
    const fridge = FLAT_3B.objects.find((o) => o.id === 'fridge');
    expect(fridge).toBeDefined();
    const after = run(still(9.1, 2.2), { x: 0, z: -1, run: true }, 300, obstacles);
    expect(after.z).toBeGreaterThan((fridge?.z ?? 0) + (fridge?.depth ?? 0) / 2);
  });

  it('slides along a wall instead of sticking to it', () => {
    // Pushing north-east against the north wall should still carry us east.
    const start = still(5, 0.45);
    const after = run(start, { x: 1, z: -1, run: false }, 120, obstacles);
    expect(after.x).toBeGreaterThan(start.x + 0.5);
  });

  it('starts every spawn point somewhere walkable', () => {
    for (const p of FLAT_3B.spawnPoints) {
      expect(isWalkable(p.x, p.z, MOVEMENT.radius, obstacles), `spawn ${p.x},${p.z}`).toBe(true);
    }
  });

  it('can stand at every interaction point', () => {
    for (const o of FLAT_3B.objects) {
      if (!o.interactAt) continue;
      expect(
        isWalkable(o.interactAt.x, o.interactAt.z, MOVEMENT.radius, obstacles),
        `${o.id}'s interaction point is blocked`,
      ).toBe(true);
    }
  });

  it('keeps a walker inside the flat from anywhere, in any direction', () => {
    for (const dir of [
      { x: 1, z: 0 },
      { x: -1, z: 0 },
      { x: 0, z: 1 },
      { x: 0, z: -1 },
      { x: 1, z: 1 },
      { x: -1, z: -1 },
    ]) {
      for (const spawn of FLAT_3B.spawnPoints) {
        const after = run(still(spawn.x, spawn.z), { ...dir, run: true }, 400, obstacles);
        expect(
          isWalkable(after.x, after.z, MOVEMENT.radius, obstacles),
          `walked somewhere illegal going ${dir.x},${dir.z} from ${spawn.x},${spawn.z}`,
        ).toBe(true);
      }
    }
  });
});

describe('coming back on himself', () => {
  const RUN_BACK = { x: 0, z: -1, run: true };
  it('brakes before he comes round, and is back at a run inside half a second', () => {
    let state: MoverState = { x: 0, z: 0, facing: 0, speed: MOVEMENT.runSpeed };
    const open = { boxes: [], arena: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 } };
    let slowest = state.speed;
    let facingThen = 0;
    let frames = 0;
    while (frames < 30) {
      state = stepMovement(state, RUN_BACK, 1 / 60, open);
      frames += 1;
      if (state.speed < slowest) {
        slowest = state.speed;
        facingThen = Math.abs(state.facing);
      }
    }
    expect(slowest).toBeLessThan(MOVEMENT.runSpeed / 2);
    /* Planted: still mostly facing the way he was going when he is slowest. */
    expect(facingThen).toBeLessThan(Math.PI / 3);
    expect(state.speed).toBeCloseTo(MOVEMENT.runSpeed, 5);
    expect(Math.abs(state.facing)).toBeCloseTo(Math.PI, 5);
  });

  it('takes an ordinary corner at full pace', () => {
    let state: MoverState = { x: 0, z: 0, facing: 0, speed: MOVEMENT.runSpeed };
    const open = { boxes: [], arena: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 } };
    for (let i = 0; i < 30; i += 1) {
      state = stepMovement(state, { x: 0.9, z: 0.43, run: true }, 1 / 60, open);
      expect(state.speed).toBeGreaterThan(MOVEMENT.runSpeed * 0.98);
    }
  });
});
