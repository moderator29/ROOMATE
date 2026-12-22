/**
 * What his feet do when the floor and his legs disagree: a wall he pushes
 * at, a lift that carries him, a stop, a turn on the spot. Each case is the
 * shipped model driven by the sim's own mover (`walkHarness.testkit.ts`).
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS, MOVEMENT, STAND_IN_MODEL } from '@roomate/content';
import type { MoveInput } from '@roomate/sim';
import { loadFile } from '../clips/posedBody.testkit.ts';
import {
  createWalker,
  heldAt,
  type WalkFrame,
  type Walker,
  type WalkerOptions,
} from './walkHarness.testkit.ts';

const STILL: MoveInput = { x: 0, z: 0, run: false };

async function walker(id: string, options: WalkerOptions = {}): Promise<Walker> {
  const character = CHARACTERS.find((c) => c.id === id);
  if (character === undefined) throw new Error(`no ${id}`);
  return createWalker(await loadFile(character.model ?? STAND_IN_MODEL), character, options);
}

/** The furthest either foot's ball moved across the floor between two frames, metres. */
function travel(frames: readonly WalkFrame[]): number {
  let most = 0;
  for (const foot of [0, 1] as const) {
    const first = (frames[0] as WalkFrame).balls[foot];
    for (const frame of frames) {
      most = Math.max(
        most,
        Math.hypot(frame.balls[foot].x - first.x, frame.balls[foot].z - first.z),
      );
    }
  }
  return most;
}

describe('pushing at a wall', () => {
  it('stands, where the clip used to tread air', async () => {
    const wall = {
      boxes: [],
      arena: { minX: -50, maxX: 50, minZ: -50, maxZ: 0.6 },
    };
    const he = await walker('billpayer', { obstacles: wall });
    const frames = he.walk(() => heldAt(MOVEMENT.walkSpeed), 3);
    const atWall = frames.slice(-60);
    expect(Math.abs((atWall[0] as WalkFrame).z - (atWall[59] as WalkFrame).z)).toBeLessThan(1e-6);
    expect((atWall[59] as WalkFrame).clip).toBe('idle');
    expect(he.rig.stalled).toBe(true);
    expect(travel(atWall)).toBeLessThan(0.005);
    /* And walks again the moment there is floor to cover. */
    const away = he.walk(() => ({ x: 0, z: -1, run: false }), 1);
    expect(he.rig.stalled).toBe(false);
    expect((away[59] as WalkFrame).clip).toBe('walk');
  });
});

describe('a floor that carries him', () => {
  /* A travelator, and a train at full speed. */
  it.each([1.5, 20])(
    'takes his planted feet with it at %s m/s: he does not step to keep up',
    async (floorSpeed) => {
      const he = await walker('boss', { floorSpeed });
      const frames = he.walk(() => STILL, 3);
      for (const frame of frames) {
        expect(frame.clip).toBe('idle');
        expect(frame.planted).toEqual([true, true]);
      }
      /* Each foot stays where it is under him, to the millimetre. */
      const first = frames[0] as WalkFrame;
      const last = frames[frames.length - 1] as WalkFrame;
      for (const foot of [0, 1] as const) {
        expect(last.balls[foot].x - last.x).toBeCloseTo(first.balls[foot].x - first.x, 3);
        expect(last.balls[foot].z - last.z).toBeCloseTo(first.balls[foot].z - first.z, 3);
      }
      expect(he.rig.gait.moving).toBe(false);
    },
  );
});

describe('stopping', () => {
  it.each([MOVEMENT.walkSpeed / 2, MOVEMENT.walkSpeed, MOVEMENT.runSpeed])(
    'from %s m/s no foot is dragged to its place',
    async (speed) => {
      const he = await walker('server');
      he.walk(() => heldAt(speed), 2.03);
      const stop = he.walk(() => STILL, 1.2);
      /* A foot on the floor stays put; one that moves has been lifted to do it. */
      let dragged = 0;
      for (const foot of [0, 1] as const) {
        for (let i = 1; i < stop.length; i += 1) {
          const now = (stop[i] as WalkFrame).balls[foot];
          const was = (stop[i - 1] as WalkFrame).balls[foot];
          if (Math.min(now.y, was.y) - he.floorY < 0.01) {
            dragged += Math.hypot(now.x - was.x, now.z - was.z);
          }
        }
      }
      /* Both feet, the whole stop: the old crossfade dragged one foot 14 to 65 cm. */
      expect(dragged).toBeLessThan(0.05);
      /* And he is settled, both feet down, inside half a second of the body stopping. */
      const settled = stop.findIndex(
        (frame, i) => i > 0 && frame.speed === 0 && frame.planted[0] && frame.planted[1],
      );
      const still = stop.findIndex((frame) => frame.speed === 0);
      expect(settled).toBeGreaterThanOrEqual(0);
      expect((settled - still) / 60).toBeLessThan(0.5);
      expect(travel(stop.slice(settled + 30))).toBeLessThan(0.004);
    },
  );
});

describe('setting off', () => {
  it('lifts a foot inside a tenth of a second and never slides the other', async () => {
    const he = await walker('rider');
    he.walk(() => STILL, 0.5);
    const start = he.walk(() => heldAt(MOVEMENT.walkSpeed), 0.6);
    const lifted = start.findIndex((frame) => !frame.planted[0] || !frame.planted[1]);
    expect(lifted).toBeGreaterThanOrEqual(0);
    expect(lifted / 60).toBeLessThan(0.1);
    /* The standing foot holds its ground while the first step is taken. */
    const first = start[lifted] as WalkFrame;
    const standing = first.planted[0] ? 0 : 1;
    let until = lifted;
    while (until < start.length && (start[until] as WalkFrame).planted[standing]) until += 1;
    expect(until - lifted).toBeGreaterThan(3);
    const held = start.slice(lifted, until).map((frame) => frame.balls[standing]);
    const from = held[0] as (typeof held)[number];
    for (const at of held) expect(Math.hypot(at.x - from.x, at.z - from.z)).toBeLessThan(0.004);
  });
});

describe('changing his mind', () => {
  /**
   * Metres both feet drag along the floor (within a centimetre of it) in the
   * second and a bit after the stick changes, averaged over the whole cast.
   * Before the feet were kept clear of the floor on a turn, a reversal at a
   * run averaged 23 cm and one raccoon dragged his 79.
   */
  const AHEAD_RUN = heldAt(MOVEMENT.runSpeed);
  it.each([
    ['sets off at a run', STILL, AHEAD_RUN],
    ['turns back on himself', heldAt(MOVEMENT.walkSpeed), { x: 0, z: -1, run: false }],
    ['turns back on himself at a run', AHEAD_RUN, { x: 0, z: -1, run: true }],
    ['takes a corner at a run', AHEAD_RUN, { x: 1, z: 0, run: true }],
  ] as const)(
    'nobody drags his feet when he %s',
    async (_, was, now) => {
      let total = 0;
      for (const character of CHARACTERS) {
        const he = await walker(character.id);
        he.walk(() => was, 2.03);
        const frames = he.walk(() => now, 1.2);
        for (const foot of [0, 1] as const) {
          for (let i = 1; i < frames.length; i += 1) {
            const at = (frames[i] as WalkFrame).balls[foot];
            const from = (frames[i - 1] as WalkFrame).balls[foot];
            if (Math.min(at.y, from.y) - he.floorY < 0.01) {
              total += Math.hypot(at.x - from.x, at.z - from.z);
            }
          }
        }
      }
      expect(total / CHARACTERS.length).toBeLessThan(0.06);
    },
    60_000,
  );
});

describe('turning on the spot', () => {
  it('steps round: no foot swivels on the floor', async () => {
    const he = await walker('gymbro');
    he.walk(() => STILL, 0.5);
    /* A flick of the stick: the body turns a quarter and has barely moved. */
    he.walk(() => ({ x: 1, z: 0, run: false }), 0.05);
    const frames = he.walk(() => STILL, 1.5);
    let steps = 0;
    for (const foot of [0, 1] as const) {
      for (let i = 1; i < frames.length; i += 1) {
        if ((frames[i - 1] as WalkFrame).planted[foot] && !(frames[i] as WalkFrame).planted[foot])
          steps += 1;
      }
    }
    expect(steps).toBeGreaterThanOrEqual(1);
    expect(steps).toBeLessThanOrEqual(4);
    const last = frames[frames.length - 1] as WalkFrame;
    expect(last.planted).toEqual([true, true]);
  });
});
