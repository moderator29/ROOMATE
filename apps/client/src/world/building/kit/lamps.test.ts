import { describe, expect, it } from 'vitest';
import type { MeshStandardMaterial } from 'three';
import { kitMaterial } from './materials.ts';

describe('the lamps on the houses', () => {
  it('can be lit: the night in their shader multiplies a light that is not nought', () => {
    const lamp = kitMaterial('lamp') as MeshStandardMaterial;
    /* three hands the shader the colour times this, so at 0 every lamp in the city was off. */
    expect(lamp.emissiveIntensity).toBeGreaterThan(0);
    expect(lamp.emissive.getHex()).not.toBe(0);
  });
});
