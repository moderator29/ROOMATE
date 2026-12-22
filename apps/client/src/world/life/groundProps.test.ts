import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { GROUND_PROPS, PILE, groundGeometry, placePile, placeTrodden } from './groundProps.ts';
import { propGeometry } from './crowdProps.ts';

describe('what has been swept up', () => {
  it.each(GROUND_PROPS)('is a small thing lying on the ground: %s', (kind) => {
    const geometry = groundGeometry(kind);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    expect(geometry.getAttribute('position').count / 3).toBeLessThan(800);
    expect(box?.min.y ?? -1).toBeGreaterThan(-0.08);
    expect(box?.max.y ?? 1).toBeLessThan(kind.endsWith('pile') ? 0.36 : 0.09);
    /* One draw with the brooms and phones: the same attributes, or the batch refuses it. */
    const prop = propGeometry('phone');
    expect(Object.keys(geometry.attributes).sort()).toEqual(Object.keys(prop.attributes).sort());
  });

  it('faces up, so the light falls on it', () => {
    const normals = groundGeometry('snow-pile').getAttribute('normal');
    expect(normals.getY(0)).toBeGreaterThan(0.5);
  });

  it('goes from a heap to a mess as it is walked through', () => {
    const tall = (whole: number): number =>
      new Vector3().setFromMatrixScale(placePile({ x: 1, z: 2 }, 0.14, whole, new Matrix4())).y;
    expect(tall(1) * PILE.height).toBeCloseTo(PILE.height);
    expect(tall(0.18)).toBeLessThan(0.2);
    const mess = placeTrodden({ x: 1, z: 2 }, 0.14, 0.18, new Matrix4());
    expect(new Vector3().setFromMatrixPosition(mess).toArray()).toEqual([1, 0.14, 2]);
    expect(new Vector3().setFromMatrixScale(mess).x).toBeGreaterThan(0.8);
  });
});
