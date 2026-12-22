import { describe, expect, it } from 'vitest';
import { BufferAttribute, PlaneGeometry } from 'three';
import { HERO_CAR } from '@roomate/content';
import { cutOpening, roofOver, sunroofParts } from './sunroof.ts';

/** A flat roof two metres wide at 1.4 m, with paint of its own on it. */
function roof(): PlaneGeometry {
  const plane = new PlaneGeometry(2, 4, 3, 3);
  plane.rotateX(-Math.PI / 2);
  plane.translate(0, 1.4, 0);
  const shade = new Float32Array(plane.getAttribute('position').count).fill(0.5);
  plane.setAttribute('shade', new BufferAttribute(shade, 1));
  return plane;
}

const HOLE = { x0: -0.4, x1: 0.5, z0: -0.7, z1: 0.1 };

describe('the open roof', () => {
  it('is a hole: nothing over the opening, and all of the roof round it', () => {
    const cut = cutOpening(roof(), HOLE, 1.3);
    for (let x = -0.95; x < 1; x += 0.1)
      for (let z = -1.95; z < 2; z += 0.1) {
        const inside = x > HOLE.x0 && x < HOLE.x1 && z > HOLE.z0 && z < HOLE.z1;
        const over = roofOver(cut, x, z);
        if (inside) expect(over).toBeNull();
        else expect(over).toBeCloseTo(1.4);
      }
    expect(cut.getAttribute('shade').getX(0)).toBeCloseTo(0.5);
    expect(cut.getAttribute('uv').count).toBe(cut.getAttribute('position').count);
  });

  it('leaves alone what is lower than the roof', () => {
    const floor = roof().translate(0, -1, 0);
    expect(roofOver(cutOpening(floor, HOLE, 1.3), 0, -0.3)).toBeCloseTo(0.4);
  });

  it('has an edge all round and its panel behind, clear of the hole', () => {
    const { opening, panel } = HERO_CAR.sunroof;
    const [edge, pane] = sunroofParts(roof()).meshes;
    edge?.geometry.computeBoundingBox();
    pane?.geometry.computeBoundingBox();
    expect(edge?.geometry.boundingBox?.min.y).toBeLessThan(1.4 - 0.05);
    expect(edge?.geometry.boundingBox?.max.x).toBeGreaterThan(opening.x1);
    expect(pane?.geometry.boundingBox?.max.z).toBeLessThan(opening.z0);
    expect(pane?.geometry.boundingBox?.max.y).toBeCloseTo(1.4 + panel.proudM);
  });
});
