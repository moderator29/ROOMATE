/**
 * Up and down a real kerb, posed by the rig the game runs: a step, not a pop
 * and not a slide, and nobody ankle deep in the paving.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CHARACTERS, KERB, MOVEMENT, STAND_IN_MODEL } from '@roomate/content';
import { loadFile } from '../clips/posedBody.testkit.ts';
import type { GroundHeight } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../../world/marketRowLayout.ts';
import { marketRowGround } from '../../world/marketRowSolid.ts';
import { frontSteps } from '../../world/road/frontSteps.ts';
import { createStand, stepStand } from './ground.ts';
import { createWalker, heldAt, type WalkFrame } from './walkHarness.testkit.ts';

/** Road up to the edge, pavement after it, or the other way about. */
const EDGE = 5;
const up: GroundHeight = (_x, z) => (z >= EDGE ? KERB.height : 0);
const down: GroundHeight = (_x, z) => (z >= EDGE ? 0 : KERB.height);
/** A toe up against the stone's face is not in the stone: this near the edge the lower ground counts. */
const AT_FACE_M = 0.012;
const under = (ground: GroundHeight, x: number, z: number): number =>
  Math.min(ground(x, z - AT_FACE_M), ground(x, z), ground(x, z + AT_FACE_M));
const IDS = ['boss', 'server', 'gymbro', 'rider'] as const;
const SPEEDS = [0.8, MOVEMENT.walkSpeed, MOVEMENT.runSpeed];

describe('his body over a kerb', () => {
  const cross = (speed: number, ground: GroundHeight, hz: number): number[] => {
    const stand = createStand();
    const heights: number[] = [];
    for (let i = 0; i <= (hz * 8) / speed; i += 1)
      heights.push(
        stepStand(stand, { x: 0, z: (i * speed) / hz, facing: 0, speed }, ground, 1 / hz),
      );
    return heights;
  };

  it('starts where he is put, and is put again when he is taken elsewhere', () => {
    const stand = createStand();
    const still = { x: 0, facing: 0, speed: 0 };
    expect(stepStand(stand, { ...still, z: 9 }, up, 1 / 60)).toBe(KERB.height);
    expect(stepStand(stand, { ...still, z: 0 }, up, 1 / 60)).toBe(0);
  });

  it('is eased up and down, never popped, and ends level', () => {
    for (const ground of [up, down]) {
      for (const speed of [0.8, MOVEMENT.walkSpeed]) {
        const heights = cross(speed, ground, 60);
        for (let i = 1; i < heights.length; i += 1)
          expect(Math.abs((heights[i] ?? 0) - (heights[i - 1] ?? 0))).toBeLessThan(0.016);
        expect(Math.min(...heights)).toBeGreaterThanOrEqual(-1e-9);
        expect(Math.max(...heights)).toBeLessThanOrEqual(KERB.height + 1e-9);
        expect(heights.at(-1)).toBeCloseTo(ground(0, 8), 3);
      }
    }
  });

  it('hops it at a run, and only at a run', () => {
    expect(Math.max(...cross(MOVEMENT.runSpeed, up, 60))).toBeGreaterThan(KERB.height + 0.02);
    expect(Math.max(...cross(MOVEMENT.walkSpeed, up, 60))).toBeLessThanOrEqual(KERB.height + 1e-9);
  });

  it('is the same at 20 frames a second as at 60', () => {
    const slow = cross(MOVEMENT.walkSpeed, up, 20);
    const quick = cross(MOVEMENT.walkSpeed, up, 60);
    slow.forEach((height, i) => {
      expect(Math.abs(height - (quick[i * 3] ?? KERB.height))).toBeLessThan(0.05);
    });
  });
});

describe('Market Row', () => {
  it('has him up on its pavement and down on its road', () => {
    const ground = marketRowGround();
    const stand = createStand();
    const at = (z: number): number =>
      stepStand(stand, { x: -18.32, z, facing: 0, speed: 0 }, ground, 1 / 60);
    expect(at(18)).toBeCloseTo(KERB.height, 3);
    expect(at(21)).toBe(0);
  });

  it('has him up on every front step, not in the stone', () => {
    const ground = marketRowGround();
    const steps = frontSteps(MARKET_ROW_LAYOUT);
    expect(steps).toHaveLength(5);
    for (const { wall, outM, top } of steps) {
      /* Just inside the front of each step, where the next one up has not begun. */
      const at = outM - 0.05;
      expect(ground(wall.x + Math.sin(wall.yaw) * at, wall.z + Math.cos(wall.yaw) * at)).toBe(top);
    }
  });
});

describe('his feet over a kerb', () => {
  const files = new Map<string, GLTF>();
  beforeAll(async () => {
    for (const id of IDS) {
      const character = CHARACTERS.find((c) => c.id === id);
      files.set(id, await loadFile(character?.model ?? STAND_IN_MODEL));
    }
  });

  const walk = (id: string, speed: number, ground: GroundHeight): [WalkFrame[], number] => {
    const character = CHARACTERS.find((c) => c.id === id);
    const gltf = files.get(id);
    if (character === undefined || gltf === undefined) throw new Error(`no ${id}`);
    const he = createWalker(gltf, character, { ground });
    return [he.walk(() => heldAt(speed), EDGE / speed + 2), he.floorY];
  };

  it('stand on the ground they are over, and never in it', () => {
    for (const id of IDS)
      for (const speed of SPEEDS)
        for (const ground of [up, down]) {
          const [frames, floorY] = walk(id, speed, ground);
          let deepest = 0;
          for (const frame of frames)
            for (const ball of frame.balls)
              deepest = Math.max(deepest, floorY + under(ground, ball.x, ball.z) - ball.y);
          expect(deepest, `${id} at ${String(speed)}`).toBeLessThan(0.03);
        }
  });

  it('do not slide while they are planted', () => {
    for (const id of IDS)
      for (const speed of SPEEDS)
        for (const ground of [up, down]) {
          const [frames, floorY] = walk(id, speed, ground);
          let worst = 0;
          for (const side of [0, 1] as const) {
            let run = 0;
            for (let i = 1; i < frames.length; i += 1) {
              const now = frames[i];
              const last = frames[i - 1];
              if (now === undefined || last === undefined) continue;
              /* Round the kerb: his first push off from standing is the gait's, not this. */
              if (Math.abs(now.z - EDGE) > 1.5 || !now.planted[side] || !last.planted[side]) {
                run = 0;
                continue;
              }
              const [a, b] = [now.balls[side], last.balls[side]];
              if (Math.min(a.y, b.y) > floorY + ground(b.x, b.z) + 0.01) continue;
              run += Math.hypot(a.x - b.x, a.z - b.z);
              worst = Math.max(worst, run);
            }
          }
          expect(worst, `${id} at ${String(speed)}`).toBeLessThan(0.03);
        }
  });
});
