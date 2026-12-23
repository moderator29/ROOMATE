/**
 * Nobody fills the phone: wherever he arrives along the Row, whichever way the
 * camera looks, whoever was standing in front of it has gone round it before
 * the first picture. Every 20 metres of both pavements.
 */

import { describe, expect, it } from 'vitest';
import { streetLens } from '../../scene/cameraFraming.ts';
import { createRoundLens } from './sidestep.ts';
import { streetAt } from './streetPeople.testkit.ts';

/** This near the glass, and this near the middle of it, a body fills a quarter of the picture. */
const NEAR_M = 2.5;
const MIDDLE_M = 0.9;
/** How far behind him the camera stands on a phone held upright. */
const LENS = streetLens(390 / 844);
const BACK_M = LENS.distance * Math.cos((LENS.pitch * Math.PI) / 180);

const STOPS = Array.from({ length: 11 }, (_, i) => -90 + i * 20);

/** How many were in the way before the rule: this check is worth nothing if nobody ever is. */
let stood = 0;

describe('the lens on Market Row', () => {
  it.each(STOPS)(
    'has nobody standing in it at x %i, on either pavement',
    (x) => {
      for (const z of [18, 33]) {
        const people = streetAt(13, { x, z }, 6);
        for (let turn = 0; turn < 16; turn += 1) {
          const [dx, dz] = [Math.sin((turn * Math.PI) / 8), Math.cos((turn * Math.PI) / 8)];
          const lens = { x: x - dx * BACK_M, z: z - dz * BACK_M };
          const inIt = (all: typeof people): string[] =>
            all
              .filter((p) => {
                const [px, pz] = [p.x - lens.x, p.z - lens.z];
                const ahead = px * dx + pz * dz;
                return ahead > 0 && ahead < NEAR_M && Math.abs(px * dz - pz * dx) < MIDDLE_M;
              })
              .filter((p) => p.activity !== 'sitting' && !p.id.startsWith('keeper-'))
              .map((p) => `${p.id} ${p.activity}, looking ${String(turn * 22.5)} degrees`);
          const drawn = [...people];
          createRoundLens().step(drawn, lens, { x: dx, z: dz }, 1 / 30);
          stood += inIt(people).length;
          expect(inIt(drawn)).toEqual([]);
        }
      }
    },
    60_000,
  );

  it('would have had somebody in the picture without the rule', () => {
    expect(stood).toBeGreaterThan(20);
  });
});
