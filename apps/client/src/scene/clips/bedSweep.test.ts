/**
 * Every place to lie down in every interior: the pillow is as high as
 * content says, and the frame's `front` and `across` are the drawn thing's
 * own length and width under him, whichever way round it is turned. A sofa
 * used to give its length as its width, so he would have sat on its end.
 */

import { describe, expect, it } from 'vitest';
import { INTERIORS } from '@roomate/content';
import { restAnchorsFor, restFrameFor } from '@roomate/sim';
import { seatGeometry } from '../props/seatGeometry.testkit.ts';

const BEDS = Object.entries(INTERIORS).flatMap(([place, interior]) =>
  interior.objects.flatMap((object) =>
    restAnchorsFor(object, 'lie').map((anchor) => ({
      name: `${place}/${object.id}`,
      object,
      /* The cushions on a sofa may be a piece of their own, lying over it. */
      drawnBy: [
        object,
        ...interior.objects.filter(
          (o) => o.kind === 'throw' && o.look === 'corner' && o.x === object.x && o.z === object.z,
        ),
      ],
      anchor,
    })),
  ),
);

describe('everywhere to lie down', () => {
  it('finds them', () => {
    expect(BEDS.length).toBeGreaterThan(8);
  });

  it('is measured along him and across him, not along the furniture', () => {
    for (const { name, object, anchor } of BEDS) {
      const frame = restFrameFor(object, 'lie', 0);
      const alongDepth = Math.round((anchor.facing - object.rotation) / 90) % 2 === 0;
      const [long, wide] = alongDepth ? [object.depth, object.width] : [object.width, object.depth];
      /* A sofa cut for a raccoon is for sitting: napping on one, an elbow is over the edge. */
      expect(frame?.across, name).toBeGreaterThan(object.look === 'open' ? 0.4 : 0.6);
      expect(frame?.across, name).toBeLessThanOrEqual(wide + 1e-6);
      expect(frame?.front, name).toBeGreaterThan(1.2);
      expect(frame?.front, name).toBeLessThan(long);
    }
  });

  it('has its pillow where content says', async () => {
    const wrong: string[] = [];
    for (const { name, object, drawnBy, anchor } of BEDS) {
      const drawn = await Promise.all(drawnBy.map((piece) => seatGeometry(piece)));
      const f = (anchor.facing * Math.PI) / 180;
      const tops = [-0.05, 0, 0.05, 0.1].flatMap((d) =>
        [-0.05, 0, 0.05].flatMap((s) =>
          drawn.flatMap(
            (piece) =>
              piece.topAt(
                anchor.x + Math.sin(f) * d + Math.cos(f) * s,
                anchor.z + Math.cos(f) * d - Math.sin(f) * s,
                3,
              ) ?? [],
          ),
        ),
      );
      const pillow = Math.max(...tops) + (object.elevation ?? 0) - anchor.surfaceY;
      if (Math.abs(pillow - (anchor.pillowM ?? 0)) > 0.04) {
        wrong.push(`${name}: drawn ${pillow.toFixed(2)}, content ${String(anchor.pillowM ?? 0)}`);
      }
    }
    expect([...new Set(wrong)]).toEqual([]);
  }, 60_000);
});
