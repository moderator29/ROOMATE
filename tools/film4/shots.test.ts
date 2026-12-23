/** What a still can only show late: a lens in somebody's fur, two bodies in one place, a cut to a shot that is not there. */

import { describe, expect, it } from 'vitest';
import { DEEP_END_PEOPLE } from '../../packages/content/src/nightlife/deepEndHall.ts';
import type { StillActor, StillSpec } from '../../apps/client/src/stills/stillStage.ts';
import { EDIT } from './edit.ts';
import { EDIT as SHORT } from './editShort.ts';
import { ACTED, SHOTS } from './shots/index.ts';

const FPS = 24;
/** How near the lens may come to the middle of a body, and two bodies to each other, metres. */
const LENS_CLEAR = 0.75;
const BODY_CLEAR = 0.55;
const TALL = 1.2;

interface Body {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const bodies = (cast: readonly StillActor[] | undefined): readonly Body[] =>
  (cast ?? [])
    .filter((who) => who.on === undefined)
    .map(({ id, x, y = 0, z }) => ({ name: id, x, y, z }));

const extras = (id: string): readonly Body[] =>
  id === 'dance-floor' ? DEEP_END_PEOPLE.map(({ id: name, x, y, z }) => ({ name, x, y, z })) : [];

function lensGap(spec: StillSpec, body: Body): number {
  const [x, y, z] = spec.cam?.pos ?? [Infinity, 0, 0];
  const high = Math.max(0, y - body.y - TALL);
  return Math.hypot(x - body.x, z - body.z, high);
}

describe.each(ACTED.map((shot) => [shot.id, shot] as const))('%s', (id, shot) => {
  const frames = Array.from({ length: Math.round(shot.seconds * FPS) }, (_, i) => shot.at(i / FPS));

  it('keeps the lens out of every body', () => {
    for (const spec of frames)
      for (const body of [...bodies(spec.cast), ...extras(id)])
        expect(lensGap(spec, body), body.name).toBeGreaterThan(LENS_CLEAR);
  });

  it('stands no body in another', () => {
    for (const spec of frames) {
      const own = bodies(spec.cast);
      own.forEach((a, i) => {
        for (const b of [...own.slice(i + 1), ...extras(id)])
          if (Math.abs(a.y - b.y) < 1)
            expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.name}, ${b.name}`).toBeGreaterThan(
              BODY_CLEAR,
            );
      });
    }
  });
});

describe('the cuts', () => {
  it.each([
    ['full', EDIT],
    ['short', SHORT],
  ] as const)('%s: uses only shots there are, inside their own length', (_, edit) => {
    for (const piece of edit.cuts) {
      const shot = SHOTS.find(({ id }) => id === piece.shot);
      expect(shot, piece.shot).toBeDefined();
      expect(piece.to ?? 0).toBeLessThanOrEqual(shot?.seconds ?? 0);
    }
  });
});
