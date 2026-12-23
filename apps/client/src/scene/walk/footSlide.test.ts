/**
 * Planted feet stay planted, for every member of the cast at every speed.
 *
 * Each shipped model is walked by the sim's own `stepMovement` and posed by
 * the same `WalkRig` the game runs (`walkHarness.testkit.ts`), and the ball
 * of each foot is followed across the floor. Before 22 December the same
 * measure read 19 to 70 cm a step; `legacy` keeps that way of playing the
 * clips so the test can show the old code failing the new line.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { Vector3 } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CHARACTERS, MOVEMENT, STAND_IN_MODEL, STRIDES } from '@roomate/content';
import { loadFile } from '../clips/posedBody.testkit.ts';
import { measureStride } from './strideMeasure.testkit.ts';
import { createWalker, footSlide, heldAt, type WalkFrame } from './walkHarness.testkit.ts';

/** A slow stroll, half stick, the middle of the blend, full stick (the trot), the run. */
const SPEEDS = [0.6, MOVEMENT.walkSpeed / 2, 1.5, MOVEMENT.walkSpeed, MOVEMENT.runSpeed];
/** Metres a planted foot may travel in a step, on average, and in the worst step of a walk. */
const MEAN_M = 0.02;
const WORST_M = 0.06;
/** Seconds a foot may be off the floor: one swing, and at a run on a slow phone a missed landing too. */
const OFF_FLOOR_S = { any: 0.5, slowRun: 1.2 } as const;

const files = new Map<string, GLTF>();
const fresh = async (id: string): Promise<GLTF> => {
  const character = CHARACTERS.find((c) => c.id === id);
  return loadFile(character?.model ?? STAND_IN_MODEL);
};

beforeAll(async () => {
  for (const character of CHARACTERS) files.set(character.id, await fresh(character.id));
}, 120_000);

describe('the stride data is the models’ own', () => {
  it.each(CHARACTERS.map((c) => c.id))('%s is measured as stored', async (id) => {
    /* Measuring seats the model, so it has a copy of its own. */
    const measured = measureStride(await fresh(id));
    const stored = STRIDES[id];
    expect(measured.legM).toBeCloseTo(stored.legM, 3);
    expect(measured.soleM).toBeCloseTo(stored.soleM, 3);
    for (const name of ['walk', 'run'] as const) {
      expect(measured[name].strideM, name).toBeCloseTo(stored[name].strideM, 3);
      expect(measured[name].cycleSeconds, name).toBeCloseTo(stored[name].cycleSeconds, 3);
      expect(measured[name].cycles, name).toBe(stored[name].cycles);
      expect(measured[name].leftLandsAt, name).toBeCloseTo(stored[name].leftLandsAt, 3);
      expect(measured[name].lands, name).toEqual(stored[name].lands);
      expect(measured[name].down, name).toEqual(stored[name].down);
    }
  });
});

describe('planted feet stay planted', () => {
  it.each(CHARACTERS.map((c) => c.id))('%s slides under 2 cm a step at every speed', (id) => {
    const character = CHARACTERS.find((c) => c.id === id);
    const gltf = files.get(id);
    if (character === undefined || gltf === undefined) throw new Error(`no model for ${id}`);
    const walker = createWalker(gltf, character);
    for (const speed of SPEEDS) {
      /* Up to speed and into the gait first; then four seconds of it. */
      walker.walk(() => heldAt(speed), 1.5);
      const slide = footSlide(
        walker.walk(() => heldAt(speed), 4),
        walker.floorY,
      );
      expect(slide.steps, `${id} takes steps at ${speed}`).toBeGreaterThan(6);
      expect(slide.meanM, `${id} at ${speed} m/s, mean`).toBeLessThan(MEAN_M);
      expect(slide.worstM, `${id} at ${speed} m/s, worst step`).toBeLessThan(WORST_M);
    }
  });

  /**
   * And every stride puts them down. A foot that missed one landing was drawn
   * back to where it had last stood, a stride behind him, and hovered from
   * then on: more than half the cast limped at a walk (23 December). At 20
   * frames a second a runner's foot is down for two of them, so there he is
   * only asked not to lose one for long.
   */
  it.each(CHARACTERS.map((c) => c.id))('%s puts each foot down, stride after stride', (id) => {
    const character = CHARACTERS.find((c) => c.id === id);
    const gltf = files.get(id);
    if (character === undefined || gltf === undefined) throw new Error(`no model for ${id}`);
    for (const hz of [20, 30, 60]) {
      for (const speed of SPEEDS) {
        const walker = createWalker(gltf, character);
        walker.walk(() => heldAt(speed), 1.5, hz);
        const frames = walker.walk(() => heldAt(speed), 6, hz);
        for (const foot of [0, 1] as const) {
          let up = 0;
          let longest = 0;
          for (const { planted } of frames) {
            up = planted[foot] ? 0 : up + 1 / hz;
            longest = Math.max(longest, up);
          }
          const most =
            hz === 20 && speed === MOVEMENT.runSpeed ? OFF_FLOOR_S.slowRun : OFF_FLOOR_S.any;
          expect(longest, `${id}'s foot ${foot} at ${speed} m/s, ${hz} fps`).toBeLessThan(most);
        }
      }
    }
  });

  /**
   * And not by squatting. A foot is easy to hold still if the hips may sink
   * to it: with 0.3 of a leg allowed, every number above passed and the trot
   * was a string of lunges. His hips stay within 0.16 of a leg of where the
   * clips alone carry them.
   */
  it('nobody sinks into a squat to keep his feet still', async () => {
    const hips = (frames: readonly WalkFrame[], floorY: number): number => {
      const at = (frame: WalkFrame, bone: string): Vector3 => {
        const found = [...(frame.joints ?? [])].find(([name]) => name.endsWith(bone));
        if (found === undefined) throw new Error(`no ${bone}`);
        return found[1];
      };
      const first = frames[0] as WalkFrame;
      const leg =
        at(first, 'LeftUpLeg').distanceTo(at(first, 'LeftLeg')) +
        at(first, 'LeftLeg').distanceTo(at(first, 'LeftFoot'));
      const heights = frames.map(
        (f) => (at(f, 'LeftUpLeg').y + at(f, 'RightUpLeg').y) / 2 - floorY,
      );
      return Math.min(...heights) / leg;
    };
    for (const character of CHARACTERS) {
      for (const speed of [MOVEMENT.walkSpeed, MOVEMENT.runSpeed]) {
        const low = async (legacy: boolean): Promise<number> => {
          const he = createWalker(await fresh(character.id), character, { joints: true, legacy });
          he.walk(() => heldAt(speed), 1.5);
          return hips(
            he.walk(() => heldAt(speed), 1.5),
            he.floorY,
          );
        };
        expect(
          (await low(true)) - (await low(false)),
          `${character.id} at ${String(speed)} m/s`,
        ).toBeLessThan(0.16);
      }
    }
  }, 180_000);

  it('holds them through a hard turn at a run, wide builds and all', () => {
    for (const character of CHARACTERS) {
      const gltf = files.get(character.id);
      if (gltf === undefined) throw new Error(`no ${character.id}`);
      const he = createWalker(gltf, character);
      he.walk(() => heldAt(MOVEMENT.runSpeed), 2);
      const frames = he.walk(() => ({ x: 1, z: 0, run: true }), 1.2);
      let travelled = 0;
      for (let i = 1; i < frames.length; i += 1) {
        for (const side of [0, 1] as const) {
          const now = frames[i];
          const last = frames[i - 1];
          if (!now?.planted[side] || !last?.planted[side]) continue;
          /* Rolling up onto the toe is not sliding: only what is flat on the floor. */
          if (Math.min(now.balls[side].y, last.balls[side].y) > he.floorY + 0.01) continue;
          travelled += Math.hypot(
            now.balls[side].x - last.balls[side].x,
            now.balls[side].z - last.balls[side].z,
          );
        }
      }
      /* Both feet, every step of it together: it was 15 cm for the Gym Bro. */
      expect(travelled, character.id).toBeLessThan(0.06);
    }
  }, 60_000);

  it('is a line the old way of playing the clips does not pass', async () => {
    for (const id of ['boss', 'server', 'gymbro'] as const) {
      const character = CHARACTERS.find((c) => c.id === id);
      if (character === undefined) throw new Error(`no ${id}`);
      const walker = createWalker(await fresh(id), character, { legacy: true });
      walker.walk(() => heldAt(MOVEMENT.walkSpeed), 1.5);
      const slide = footSlide(
        walker.walk(() => heldAt(MOVEMENT.walkSpeed), 4),
        walker.floorY,
      );
      expect(slide.meanM, `${id}, the old way`).toBeGreaterThan(0.2);
    }
  });

  it('holds at 30 frames a second as at 60', () => {
    const character = CHARACTERS.find((c) => c.id === 'boss');
    const gltf = files.get('boss');
    if (character === undefined || gltf === undefined) throw new Error('no boss');
    const walker = createWalker(gltf, character);
    walker.walk(() => heldAt(MOVEMENT.walkSpeed), 1.5, 30);
    const slide = footSlide(
      walker.walk(() => heldAt(MOVEMENT.walkSpeed), 4, 30),
      walker.floorY,
    );
    expect(slide.meanM).toBeLessThan(MEAN_M);
  });
});

describe('a step aside for somebody', () => {
  it('is walked by his feet, though he himself is standing', async () => {
    for (const id of ['freeloader', 'boss', 'gymbro'] as const) {
      const character = CHARACTERS.find((c) => c.id === id);
      if (character === undefined) throw new Error(`no ${id}`);
      const walker = createWalker(await fresh(id), character, { stepAside: 0.6 });
      walker.walk(() => heldAt(0), 0.5);
      const frames = walker.walk(() => heldAt(0), 2);
      expect(frames.at(-1)?.clip, id).toBe('walk');
      const slide = footSlide(frames, walker.floorY);
      expect(slide.steps, `${id} takes steps`).toBeGreaterThanOrEqual(3);
      expect(slide.meanM, `${id} slides`).toBeLessThan(MEAN_M * 2);
    }
  });
});
