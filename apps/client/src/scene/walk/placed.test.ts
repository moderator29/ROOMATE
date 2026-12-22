import { describe, expect, it } from 'vitest';
import { CHARACTERS, MOVEMENT, STAND_IN_MODEL } from '@roomate/content';
import type { MoveInput } from '@roomate/sim';
import { loadFile } from '../clips/posedBody.testkit.ts';
import { createStand, stepStand } from './ground.ts';
import { PlaceWatch } from './placed.ts';
import { createWalker, heldAt, type WalkFrame, type Walker } from './walkHarness.testkit.ts';

const STILL: MoveInput = { x: 0, z: 0, run: false };
const FRAME = 1 / 60;

/** How far his further foot is from him over the floor, metres. */
const spread = (f: WalkFrame): number =>
  Math.max(...f.balls.map((ball) => Math.hypot(ball.x - f.x, ball.z - f.z)));

async function boss(): Promise<Walker> {
  const character = CHARACTERS.find((one) => one.id === 'boss');
  if (character === undefined) throw new Error('no boss');
  return createWalker(await loadFile(character.model ?? STAND_IN_MODEL), character);
}

describe('put somewhere, not walked there', () => {
  it('lets go of his feet and his lean in the very frame, however short the jump', async () => {
    for (const jump of [0.4, 0.9, 6]) {
      const walker = await boss();
      const before = walker.walk(() => STILL, 1).at(-1) as WalkFrame;
      walker.put(before.x + jump, before.z, 2);
      const [now] = walker.walk(() => STILL, FRAME) as [WalkFrame];
      expect(walker.rig.placed).toBe(true);
      /* His feet are under him where he is now: a leg used to reach back `jump` metres. */
      expect(spread(now)).toBeLessThan(spread(before) + 0.02);
      expect(Math.abs(now.pitch)).toBeLessThan(0.001);
    }
  });

  it('holds on through a long slow frame at a run, and the short one after it', async () => {
    const walker = await boss();
    const run = heldAt(MOVEMENT.runSpeed);
    walker.walk(() => run, 1.5);
    walker.walk(() => run, 0.5, 2);
    expect(walker.rig.placed).toBe(false);
    walker.walk(() => run, FRAME);
    expect(walker.rig.placed).toBe(false);
  });

  it('keeps a foot on the floor however slow the frames, walking or shown on the spot', async () => {
    const nurse = CHARACTERS.find((one) => one.id === 'nurse');
    if (nurse === undefined) throw new Error('no nurse');
    for (const onTheSpot of [false, true]) {
      for (const hz of [15, 6, 2]) {
        const walker = createWalker(await loadFile(nurse.model ?? STAND_IN_MODEL), nurse, {
          onTheSpot,
        });
        walker.walk(() => heldAt(1.8), 2);
        for (const { balls } of walker.walk(() => heldAt(1.8), 5, hz)) {
          /* Held behind him by a long frame both legs trailed, and he hung in the air. */
          expect(Math.min(balls[0].y, balls[1].y) - walker.floorY).toBeLessThan(0.06);
        }
      }
    }
  });

  it('judges a long frame seen a frame late by the longer clock', () => {
    const watch = new PlaceWatch();
    watch.step(0, 0, FRAME);
    watch.step(0, 0, 0.5);
    /* The rig reads a body one frame after it moved: half a second of running, on a 60th's clock. */
    expect(watch.step(0, MOVEMENT.runSpeed * 0.5, FRAME)).toBe(false);
  });

  it('rides a train without being put anywhere, and still sees a jump off it', () => {
    const watch = new PlaceWatch();
    let x = 0;
    let speed = 0;
    watch.step(x, 0, FRAME);
    for (let i = 0; i < 600; i += 1) {
      speed = Math.min(20, speed + 2 * FRAME);
      x += speed * FRAME;
      expect(watch.step(x, 0, FRAME)).toBe(false);
    }
    expect(watch.step(x + 5, 0, FRAME)).toBe(true);
    /* Put on his feet there, he stays put. */
    expect(watch.step(x + 5, 0, FRAME)).toBe(false);
  });

  it('walks a small correction rather than cutting to it', async () => {
    const walker = await boss();
    const before = walker.walk(() => STILL, 1).at(-1) as WalkFrame;
    walker.put(before.x + 0.1, before.z);
    walker.walk(() => STILL, FRAME);
    expect(walker.rig.placed).toBe(false);
  });

  it('stands him at the new ground at once', () => {
    const stand = createStand();
    const kerb = (x: number): number => (x > 0.3 ? 0.14 : 0);
    const he = { x: 0, z: 0, facing: 0, speed: 0 };
    stepStand(stand, he, kerb, FRAME);
    expect(stepStand(stand, { ...he, x: 0.5 }, kerb, FRAME)).toBe(0.14);
    /* A step's worth is still eased up. */
    const slow = createStand();
    stepStand(slow, { ...he, x: 0.25 }, kerb, FRAME);
    expect(stepStand(slow, { ...he, x: 0.32 }, kerb, FRAME)).toBeLessThan(0.05);
  });
});
