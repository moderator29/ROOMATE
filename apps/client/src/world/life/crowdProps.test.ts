import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import { BROOM, PROP_KINDS, placeProp, propGeometry } from './crowdProps.ts';

describe('the things in the crowd’s hands', () => {
  it('builds every prop small: well under a hundred triangles each but the broom', () => {
    for (const kind of PROP_KINDS) {
      const geometry = propGeometry(kind);
      const triangles = geometry.getAttribute('position').count / 3;
      expect(triangles).toBeGreaterThan(0);
      expect(triangles).toBeLessThan(kind === 'sweeping' ? 140 : 110);
      geometry.dispose();
    }
  });

  it('holds a prop at the body, and a phone up in front of the chest when raised', () => {
    const body = { x: 4, y: 0, z: -2, facing: 0 };
    const at = (kind: (typeof PROP_KINDS)[number], raised: boolean): Vector3 =>
      new Vector3().setFromMatrixPosition(placeProp(kind, body, 1, raised, 0, new Matrix4()));
    for (const kind of PROP_KINDS) {
      const p = at(kind, false);
      expect(Math.hypot(p.x - body.x, p.z - body.z)).toBeLessThan(0.35);
      expect(p.y).toBeGreaterThan(0.3);
      expect(p.y).toBeLessThan(0.8);
    }
    const reading = at('phone', true);
    // Facing +z, the raised phone is in front and higher than the hand at the side.
    expect(reading.z).toBeGreaterThan(body.z + 0.1);
    expect(reading.y).toBeGreaterThan(at('phone', false).y);
  });
});

describe('a broom', () => {
  it('sweeps the ground, not the earth under it', () => {
    const geometry = propGeometry('sweeping');
    geometry.computeBoundingBox();
    const lowest = BROOM.gripY + (geometry.boundingBox?.min.y ?? -9);
    expect(lowest).toBeGreaterThan(-0.03);
    expect(lowest).toBeLessThan(0.04);
    geometry.dispose();
  });
});
