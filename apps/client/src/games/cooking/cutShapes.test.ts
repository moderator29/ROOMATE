import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { COOK_CUTS, type CutForm } from '@roomate/content';
import { cutShape, thickOf } from './cutShapes.ts';
import { KITCHEN } from './look.ts';

const FORMS = [...new Set(Object.values(COOK_CUTS).map((cut) => cut.form))];
/** Triangles in a whole pan of slices, whatever was bought. */
const PAN_MOST = 16_000;

/** Six times what a closed shape holds, and below nothing if it is inside out. */
function holds(form: CutForm, from: number, to: number): number {
  const shape = cutShape(form, from, to, 5);
  const spots = shape.getAttribute('position');
  const index = shape.getIndex();
  if (index === null) throw new Error('no index');
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let sum = 0;
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(spots, index.getX(i));
    b.fromBufferAttribute(spots, index.getX(i + 1));
    c.fromBufferAttribute(spots, index.getX(i + 2));
    sum += a.dot(b.cross(c));
  }
  return sum;
}

describe.each(FORMS)('a %s, cut', (form) => {
  it('is the right way out, and its slices are the whole of it', () => {
    const slices = [0, 1.1, 2, 2.9, 4, 5].flatMap((from, i, all) => {
      const to = all[i + 1];
      return to === undefined ? [] : [holds(form, from, to)];
    });
    for (const one of slices) expect(one).toBeGreaterThan(0);
    const whole = holds(form, 0, 5);
    const sum = slices.reduce((so, one) => so + one, 0);
    expect(Math.abs(sum - whole) / whole).toBeLessThan(0.12);
  });

  it('is as long as it was cut, no fatter than the knife clears, and has no hole in its numbers', () => {
    const shape = cutShape(form, 1.2, 2.3, 5);
    shape.computeBoundingBox();
    const size = shape.boundingBox?.getSize(new Vector3());
    expect(Math.abs((size?.x ?? 0) - 1.1 * KITCHEN.slice)).toBeLessThan(0.004);
    expect(size?.y ?? 9).toBeLessThan(0.1);
    expect(thickOf(form)).toBeLessThanOrEqual(0.045);
    for (const name of ['position', 'normal', 'uv', 'where']) {
      const every = [...shape.getAttribute(name).array].every((v) => Number.isFinite(v));
      expect(every, name).toBe(true);
    }
  });

  it('is light enough to fill a pan with', () => {
    let sum = 0;
    for (let i = 0; i < 5; i += 1) sum += (cutShape(form, i, i + 1, 5).getIndex()?.count ?? 0) / 3;
    expect(sum * 3).toBeLessThan(PAN_MOST);
  });
});
