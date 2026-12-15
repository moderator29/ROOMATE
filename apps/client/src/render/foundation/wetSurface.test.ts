import { describe, expect, it } from 'vitest';
import { MeshStandardMaterial } from 'three';
import { makeWetSurface } from './wetSurface.ts';

describe('wet ground', () => {
  it('soaks the material it is handed and keeps it a standard material', () => {
    const dry = new MeshStandardMaterial({ roughness: 0.8 });
    const wet = makeWetSurface(dry);
    expect(wet.material).toBe(dry);
    expect(wet.material).toBeInstanceOf(MeshStandardMaterial);
    expect(Object.keys((dry as MeshStandardMaterial & { uniforms: object }).uniforms)).toContain(
      'uWetness',
    );
  });

  it('holds wetness between dry and soaked', () => {
    const wet = makeWetSurface({ color: '#888888' });
    const uniforms = (
      wet.material as MeshStandardMaterial & { uniforms: Record<string, { value: number }> }
    ).uniforms;
    wet.setWetness(1.6);
    expect(uniforms['uWetness']?.value).toBe(1);
    wet.setWetness(-1);
    expect(uniforms['uWetness']?.value).toBe(0);
  });
});
