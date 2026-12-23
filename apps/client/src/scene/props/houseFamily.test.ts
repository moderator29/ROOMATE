import { describe, expect, it } from 'vitest';
import {
  BufferAttribute,
  DoubleSide,
  FrontSide,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Texture,
} from 'three';
import { houseMaterial, joinHouse } from './houseFamily.ts';

/** What decides the shader, for materials that glow alike. */
const kind = (one: MeshStandardMaterial): string =>
  JSON.stringify([
    one.type,
    one.defines,
    one.map !== null,
    one.normalMap !== null,
    one.roughnessMap !== null,
    one.metalnessMap !== null,
    one.side,
    one.transparent,
    one.alphaTest > 0,
    one.forceSinglePass,
  ]);

describe('the house family', () => {
  it('makes one kind of a bare, a one-sided, a pictured and a physical material', () => {
    const bare = new MeshStandardMaterial({ side: DoubleSide });
    const oneSided = new MeshStandardMaterial({ side: FrontSide, map: new Texture() });
    const physical = new MeshPhysicalMaterial({ ior: 1.45, normalMap: new Texture() });
    const kinds = new Set([bare, oneSided, physical].map((one) => kind(houseMaterial(one))));
    expect(kinds.size).toBe(1);
  });

  it('cuts leaves out instead of blending them, and leaves glass see-through', () => {
    const leaf = houseMaterial(new MeshStandardMaterial({ map: new Texture(), transparent: true }));
    const glass = houseMaterial(new MeshStandardMaterial({ transparent: true, opacity: 0.3 }));
    expect([leaf.transparent, leaf.alphaTest > 0]).toEqual([false, true]);
    expect([glass.transparent, glass.alphaTest, glass.opacity]).toEqual([true, 0, 0.3]);
  });

  it('turns the bumps over once for the tangents it takes away', () => {
    const material = new MeshStandardMaterial({ normalMap: new Texture() });
    const shape = () => {
      const plane = new PlaneGeometry();
      plane.setAttribute('tangent', new BufferAttribute(new Float32Array(16), 4));
      return plane;
    };
    const one = new Mesh(shape(), material);
    one.add(new Mesh(shape(), material));
    joinHouse(one);
    joinHouse(one);
    expect(one.geometry.hasAttribute('tangent')).toBe(false);
    expect(material.normalScale.toArray()).toEqual([1, -1]);
  });
});
