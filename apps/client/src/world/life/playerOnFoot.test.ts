import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Object3D } from 'three';
import { readFileSync } from 'node:fs';
import { PLAYER_STEP_S, createFootsteps } from './playerOnFoot.ts';
import { bubblePlace } from './TalkBubbles.tsx';

describe('the player as the street sees them', () => {
  it('reads a walk as a walk, and which way', () => {
    const feet = createFootsteps();
    let seen = feet.step({ x: 0, z: 0 }, 0.05);
    for (let i = 1; i <= 20; i += 1) seen = feet.step({ x: i * 0.11, z: 0 }, 0.05);
    expect(seen.speed).toBeCloseTo(2.2, 1);
    expect(seen.heading).toBeCloseTo(Math.PI / 2);
  });

  it('reads the same walk on a phone too slow for it, where he covers only his own step', () => {
    /* The player's own cap, which is not exported: if it moves, this has to. */
    const player = readFileSync(new URL('../../scene/LocalPlayer.tsx', import.meta.url), 'utf8');
    expect(player).toContain('const MAX_STEP_SECONDS = 1 / 15;');
    const feet = createFootsteps();
    let seen = feet.step({ x: 0, z: 0 }, 0.4);
    for (let i = 1; i <= 20; i += 1) seen = feet.step({ x: i * 2.2 * PLAYER_STEP_S, z: 0 }, 0.4);
    expect(seen.speed).toBeCloseTo(2.2, 1);
  });

  it('does not take a door or a journey for a sprint', () => {
    const feet = createFootsteps();
    feet.step({ x: 0, z: 0 }, 0.05);
    expect(feet.step({ x: 40, z: 0 }, 0.05).speed).toBe(0);
  });
});

describe('a bubble near the edge', () => {
  it('stays on a phone screen whichever side the speaker is', () => {
    const camera = new PerspectiveCamera(55, 390 / 844, 0.1, 100);
    camera.updateMatrixWorld();
    for (const x of [-3, 0, 3]) {
      const speaker = new Object3D();
      speaker.position.set(x, 0, -5);
      speaker.updateMatrixWorld();
      const [at] = bubblePlace(speaker, camera, { width: 390, height: 844 });
      expect(at).toBeGreaterThanOrEqual(104);
      expect(at).toBeLessThanOrEqual(390 - 104);
    }
  });
});
