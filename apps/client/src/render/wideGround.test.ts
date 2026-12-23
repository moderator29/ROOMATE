import { expect, it } from 'vitest';
import { PlaneGeometry, Vector3 } from 'three';
import { GROUND_SQUARE_M, wideGround } from './wideGround.ts';

it('covers a district with no triangle longer than a square is wide', () => {
  const ground = wideGround(1106, 1014);
  const at = ground.getAttribute('position');
  const corner = (i: number): Vector3 =>
    new Vector3().fromBufferAttribute(at, ground.index?.getX(i) ?? i);
  const triangles = (ground.index?.count ?? 0) / 3;
  expect(triangles).toBeGreaterThan(2);
  expect(triangles).toBeLessThan(3000);
  for (let t = 0; t < triangles; t += 1) {
    const [a, b, c] = [corner(t * 3), corner(t * 3 + 1), corner(t * 3 + 2)];
    const longest = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
    expect(longest).toBeLessThanOrEqual(GROUND_SQUARE_M * Math.SQRT2 + 1e-6);
  }
});

it('is the same ground: as wide, and its picture laid the same way', () => {
  const [whole, squares] = [new PlaneGeometry(1106, 1014), wideGround(1106, 1014)];
  whole.computeBoundingBox();
  squares.computeBoundingBox();
  expect(squares.boundingBox).toEqual(whole.boundingBox);
  const [at, uv] = [squares.getAttribute('position'), squares.getAttribute('uv')];
  for (let i = 0; i < at.count; i += 1) {
    expect(uv.getX(i)).toBeCloseTo(at.getX(i) / 1106 + 0.5, 5);
    expect(uv.getY(i)).toBeCloseTo(at.getY(i) / 1014 + 0.5, 5);
  }
});
