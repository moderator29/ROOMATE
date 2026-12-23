/**
 * Two who talk look at each other: it was only ever the listener who did, and
 * whoever spoke stared past him wherever his clip took his head (23 December).
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { TALK_EYES } from '@roomate/content';
import { LIP_RATE, startTalking, type VoiceEnvelope } from '../face/lipFlap.ts';
import type { Motion } from '../motion.ts';
import { CastActing } from './castActing.ts';

const LINE_S = 4;
const VOICE: VoiceEnvelope = { levels: new Float32Array(LINE_S * LIP_RATE).fill(0.6) };
const FPS = 30;
/** A clock of the test's own, moved on from one test to the next: the voices outlive a cast. */
let start = 1000;

const at = (x: number, z: number, facing = 0): Motion => ({ x, z, facing, speed: 0, action: null });
/** Radians from the way `from` is looking to where `to` stands. */
function off(from: Motion, to: Motion): number {
  const look = from.lookAt;
  if (look === null || look === undefined) return Infinity;
  const turn =
    Math.atan2(look.x - from.x, look.z - from.z) - Math.atan2(to.x - from.x, to.z - from.z);
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
}

describe('two who talk', () => {
  beforeEach(() => {
    start += 100;
  });

  let cast = new CastActing();
  beforeEach(() => {
    cast = new CastActing();
  });
  function play(who: Record<string, Motion>, from: number, to: number, each: () => void): void {
    for (let t = from; t < to; t += 1 / FPS) {
      for (const [id, motion] of Object.entries(who)) cast.act(id, motion, start + t);
      each();
    }
  }

  it('look at each other, with small glances away', () => {
    const [a, b] = [at(0, 0, 0), at(0.4, 2, Math.PI)];
    play({ a, b }, 0, 0.5, () => undefined);
    startTalking('a', VOICE, start + 0.5);
    let frames = 0;
    let straight = 0;
    let worst = 0;
    play({ a, b }, 0.5, 1.6, () => undefined);
    play({ a, b }, 1.6, LINE_S, () => {
      frames += 1;
      for (const angle of [off(a, b), off(b, a)]) worst = Math.max(worst, angle);
      if (off(a, b) < 0.01) straight += 1;
    });
    expect(worst).toBeLessThan(TALK_EYES.glance.yaw + 0.01);
    expect(straight / frames).toBeGreaterThan(0.6);
    expect(straight).toBeLessThan(frames);
  });

  it('answers whoever spoke to him, not whoever is nearest', () => {
    const [a, b, near] = [at(0, 0, 0), at(0, 4, Math.PI), at(1, 0.5, 0)];
    play({ a, b, near }, 0, 0.1, () => undefined);
    startTalking('b', VOICE, start + 0.1);
    play({ a, b, near }, 0.1, LINE_S + 1, () => undefined);
    startTalking('a', VOICE, start + LINE_S + 1);
    let most = 0;
    play({ a, b, near }, LINE_S + 1.1, LINE_S + 3, () => {
      most = Math.max(most, off(a, b));
    });
    expect(most).toBeLessThan(TALK_EYES.glance.yaw + 0.01);
  });

  it('does not turn round to somebody behind him', () => {
    const [a, b] = [at(0, 0, 0), at(0, -2, 0)];
    play({ a, b }, 0, 0.1, () => undefined);
    startTalking('a', VOICE, start + 0.1);
    let turned = false;
    play({ a, b }, 1.5, 3, () => {
      turned ||= off(a, b) < 0.5;
    });
    expect(turned).toBe(false);
  });

  it('finds somebody to say it to as soon as he can see him', () => {
    const [a, b] = [at(0, 0, 0), at(0, -2, 0)];
    play({ a, b }, 0, 0.1, () => undefined);
    startTalking('a', VOICE, start + 0.1);
    play({ a, b }, 0.1, 1.5, () => undefined);
    a.facing = Math.PI;
    play({ a, b }, 1.5, 1.6, () => undefined);
    expect(off(a, b)).toBeLessThan(TALK_EYES.glance.yaw + 0.01);
  });
});
