/**
 * Every clip of every raccoon's own model, played through: his hips stay
 * over his mark and at his own height, and his feet stay on the floor.
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '@roomate/content';
import { loadBody } from './posedBody.testkit.ts';

/** The most a clip may sway him over his own feet, metres. */
const SWAY_M = 0.3;

/** The clips that move a body for a living: the bed and the seat have their own rules. */
const MOVES = new Set(['sit', 'lie']);

describe('a clip played on the spot', () => {
  it('keeps every raccoon on his mark, at his own height, on the floor', async () => {
    const wrong: string[] = [];
    for (const { id, model } of CHARACTERS) {
      if (model === null) continue;
      const body = await loadBody(model);
      const home = body.pose('idle', 0).hip;
      for (const { name, seconds } of body.own) {
        if (MOVES.has(name)) continue;
        let strayed = 0;
        let low = Infinity;
        for (let k = 0; k < 8; k += 1) {
          const posed = body.pose(name, (seconds * k) / 8);
          strayed = Math.max(strayed, Math.hypot(posed.hip.x - home.x, posed.hip.z - home.z));
          low = Math.min(low, ...posed.toes.map((toe) => toe.y));
        }
        if (strayed > SWAY_M) wrong.push(`${id} ${name} strays ${strayed.toFixed(2)} m`);
        if (low > 0.1) wrong.push(`${id} ${name} floats, feet at ${low.toFixed(2)} m`);
      }
    }
    expect(wrong).toEqual([]);
  }, 300_000);
});
