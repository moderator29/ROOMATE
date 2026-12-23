import { describe, expect, it } from 'vitest';
import { FACE_RIGS, type CharacterId } from '@roomate/content';
import { SkinnedMesh } from 'three';
import { loadFile } from '../clips/posedBody.testkit.ts';
import { BEHIND_LENS, behindLens, lensesOf, surfacesUnder } from './lensDepth.ts';
import { FACE_FRAGMENT_BODY } from './faceShader.ts';

/** Everybody with glasses standing clear of the fur that an eye is drawn on. */
const EYED: readonly CharacterId[] = [
  'banker',
  'billpayer',
  'freeloader',
  'landlord',
  'nightowl',
  'nurse',
  'student',
  'bosslady',
];

describe('the eyes he is drawn with', () => {
  /* From above, the Freeloader looked out through his glasses and over them at once. */
  it.each(EYED)('%s: on the lens, and not again on the fur behind it', async (who) => {
    const rig = FACE_RIGS[who];
    if (rig === undefined) throw new Error('no face');
    const { scene } = await loadFile(`/assets/raccoon/${who}.glb`);
    let [on, off] = [0, 0];
    scene.traverse((child) => {
      if (!(child instanceof SkinnedMesh)) return;
      const { geometry } = child as SkinnedMesh;
      const [right, left] = lensesOf(geometry, rig);
      for (const [side, lens] of [
        [1, right],
        [-1, left],
      ] as const) {
        expect(lens.plane.w, 'a lens was found').toBeGreaterThan(0);
        for (const { x, y, depths } of surfacesUnder(geometry, rig.eye, side)) {
          if (y >= lens.rim) continue;
          const [first, ...rest] = depths;
          if (first === undefined) continue;
          expect(behindLens(lens, x, y, first), `the front at ${String(x)}, ${String(y)}`).toBe(0);
          on += 1;
          /* A lens has its own thickness; past that it is him. */
          for (const z of rest.filter((deep) => first - deep > 0.018)) {
            expect(behindLens(lens, x, y, z), `behind at ${String(x)}, ${String(y)}`).toBe(1);
            off += 1;
          }
        }
      }
    });
    expect(on).toBeGreaterThan(30);
    expect(off).toBeGreaterThan(30);
  });

  it('are drawn by that rule', () => {
    expect(FACE_FRAGMENT_BODY).toContain(BEHIND_LENS);
    /* The eye painted on the skin is covered on the lens and behind it alike. */
    expect(FACE_FRAGMENT_BODY).toMatch(
      /col = mix\(col, mix\(under, roomateFaceLid, behindLens\), cover \* mask/,
    );
    expect(FACE_FRAGMENT_BODY).toMatch(/shown \* eyeMask/);
  });
});
