import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteriorObjectDef } from '@roomate/content';
import { seatGeometry } from '../seatGeometry.testkit.ts';

const named = (id: string): InteriorObjectDef => {
  const found = FLAT_3B.objects.find((object) => object.id === id);
  if (found === undefined) throw new Error(`Flat 3B has no ${id}.`);
  return found;
};

describe('what lies on the sofa', () => {
  const sofa = named('sofa');
  const lying = named('throw-sofa');

  it('has the sofa’s own place and size, so a sofa cut lower cannot leave it in the air', () => {
    const { x, z, width, depth, height, rotation } = sofa;
    expect(lying).toMatchObject({ x, z, width, depth, height, rotation });
  });

  it.each([1, 0.85, 0.7])('comes down with a sofa %s of its height', async (share) => {
    const cut = { ...sofa, height: sofa.height * share };
    const seat = await seatGeometry(cut);
    const on = await seatGeometry({ ...lying, height: cut.height });
    const above = (x: number, z: number): number =>
      (on.topAt(x, z, 3) ?? NaN) - (seat.topAt(x, z, 3) ?? NaN);
    /* The flat cushion where he naps: as thick as itself off the seat, no more. */
    const cushion = above(sofa.x - sofa.width / 2 + 0.34, sofa.z - 0.04);
    expect(cushion).toBeGreaterThan(0.06);
    expect(cushion).toBeLessThan(0.19);
    /* The throw, over the middle of the other arm. */
    const thrown = above(sofa.x + sofa.width / 2 - 0.1, sofa.z - 0.12);
    expect(thrown).toBeGreaterThan(-0.005);
    expect(thrown).toBeLessThan(0.05);
  });
});
