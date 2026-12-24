import { MeshStandardMaterial, Texture } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FLAT_3B, homeLightAt } from '@roomate/content';
import { houseMaterial, setHouseRoom } from './houseFamily.ts';

describe('modelled furniture in a lit home', () => {
  afterEach(() => {
    setHouseRoom(null);
  });

  it('wears the room, whether it landed before the room was lit or after', () => {
    const picture = new Texture();
    const early = houseMaterial(new MeshStandardMaterial());
    setHouseRoom({ picture, strength: 0.16 });
    const late = houseMaterial(new MeshStandardMaterial());
    for (const material of [early, late]) {
      expect(material.envMap).toBe(picture);
      expect(material.envMapIntensity).toBe(0.16);
    }
  });

  it('is handed back to the sky when he leaves', () => {
    const material = houseMaterial(new MeshStandardMaterial());
    setHouseRoom({ picture: new Texture(), strength: 0.16 });
    setHouseRoom(null);
    expect(material.envMap).toBeNull();
    expect(material.envMapIntensity).toBe(1);
  });

  it('has the room’s light in flat 3B at every hour, so no plant stands black by night', () => {
    const { light } = FLAT_3B;
    if (light === undefined) throw new Error('Flat 3B has no light of its own.');
    expect(light.room).toBeDefined();
    for (const hour of [0, 6, 12, 18, 21])
      expect(homeLightAt({ light }, hour).onThings ?? 0, String(hour)).toBeGreaterThan(0.1);
  });
});
