import { describe, expect, it } from 'vitest';
import { FINISHES } from '@roomate/content';
import { exitSign, RUNNING_RACCOON } from './exitSign.js';
import { PartSink } from './sink.js';

const face = { ox: 0, oz: 0, theta: 0, width: 4 };

describe('the way out', () => {
  it('is one raccoon, drawn square by square on a grid without a gap', () => {
    for (const row of RUNNING_RACCOON) {
      expect(row).toHaveLength(RUNNING_RACCOON[0].length);
      expect(row).toMatch(/^[.#]+$/);
    }
    /* Ears at the top on the right, and a tail with rings on it out behind. */
    expect(RUNNING_RACCOON[0].match(/#+/g)).toHaveLength(2);
    expect(RUNNING_RACCOON[3].slice(0, 12)).toMatch(/#\.#.*\.#/);
  });

  it('stays inside the green, and is left off where it could not be made out', () => {
    const [near, far] = [new PartSink(), new PartSink()];
    exitSign(near, face, [-0.3, 0.3], [2, 2.2], 0.01, true);
    exitSign(far, face, [-0.3, 0.3], [2, 2.2], 0.01, false);
    expect(far.quads).toHaveLength(1);
    expect(near.quads.length).toBeLessThan(50);
    expect(near.quads[0]?.tint).toBe(FINISHES['exit-green'].tint);
    for (const quad of near.quads) {
      expect(Math.abs(quad.x) + quad.width / 2).toBeLessThanOrEqual(0.3 + 1e-9);
      expect(quad.y - quad.height / 2).toBeGreaterThanOrEqual(2 - 1e-9);
      expect(quad.y + quad.height / 2).toBeLessThanOrEqual(2.2 + 1e-9);
    }
  });
});
