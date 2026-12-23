import { describe, expect, it } from 'vitest';
import {
  Bone,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
} from 'three';
import { measureNormalisation } from '../scene/normaliseCharacter.ts';
import { SHADOW_ONLY_LAYER } from '../render/shadowOnly.ts';
import { attachLods, castLight, characterLodUrls, throwNoShadow } from './characterLod.ts';

function rigged(name: string): { root: Group; mesh: SkinnedMesh; bones: Bone[] } {
  const root = new Group();
  const hips = new Bone();
  hips.name = 'mixamorig:Hips';
  const spine = new Bone();
  spine.name = 'mixamorig:Spine';
  hips.add(spine);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  geometry.setAttribute(
    'skinIndex',
    new Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4),
  );
  geometry.setAttribute(
    'skinWeight',
    new Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4),
  );
  const mesh = new SkinnedMesh(geometry, new MeshStandardMaterial());
  mesh.name = name;
  root.add(hips, mesh);
  mesh.bind(new Skeleton([hips, spine]));
  return { root, mesh, bones: [hips, spine] };
}

describe('character far levels', () => {
  it('sit beside the model, in a lod folder', () => {
    expect(characterLodUrls('/assets/raccoon/boss.glb')).toEqual([
      '/assets/raccoon/lod/boss.lod1.glb',
      '/assets/raccoon/lod/boss.lod2.glb',
    ]);
  });

  it('are bound to the raccoon’s own bones, hidden until chosen', () => {
    const raccoon = rigged('body');
    const far = rigged('body');
    const [level1] = attachLods(raccoon.root, [far.root]);
    expect(level1).toHaveLength(1);
    const mesh = level1?.[0];
    expect(mesh?.visible).toBe(false);
    expect(mesh?.skeleton.bones).toEqual(raccoon.bones);
    expect(mesh?.material).not.toBe(far.mesh.material);
    expect(mesh?.material).not.toBe(raccoon.mesh.material);
    expect(mesh?.parent).toBe(raccoon.root);
  });

  it('are left out when a bone is missing, so the raccoon stays at full detail', () => {
    const raccoon = rigged('body');
    const far = rigged('body');
    far.bones[1]!.name = 'somewhere-else'; // the second bone exists: rigged() made two
    expect(attachLods(raccoon.root, [far.root])[0]).toEqual([]);
  });

  it('never change the size he is measured at, however early they arrive', () => {
    const raccoon = rigged('body');
    const alone = measureNormalisation(raccoon.root).measuredHeight;
    const far = rigged('body');
    far.mesh.geometry.scale(3, 3, 3);
    expect(attachLods(raccoon.root, [far.root])[0]).toHaveLength(1);
    expect(measureNormalisation(raccoon.root).measuredHeight).toBeCloseTo(alone);
  });
});

describe('the shadow a light level throws for him', () => {
  const dressed = () => {
    const raccoon = rigged('body');
    raccoon.mesh.castShadow = true;
    const coat = rigged('coat').mesh;
    coat.castShadow = true;
    raccoon.root.add(coat);
    const levels = attachLods(raccoon.root, [rigged('body').root, rigged('body').root]);
    return { raccoon, coat, levels };
  };

  it('is cast by one mesh only the sun sees, on his own bones', () => {
    const { raccoon, coat, levels } = dressed();
    const made = castLight([raccoon.mesh, coat], levels);
    expect(made).toHaveLength(1);
    const mesh = made?.[0];
    expect(mesh?.castShadow).toBe(true);
    expect(mesh?.layers.mask).toBe(1 << SHADOW_ONLY_LAYER);
    expect(mesh?.skeleton.bones).toEqual(raccoon.bones);
    expect(mesh?.geometry).toBe(levels[1]?.[0]?.geometry);
    expect(raccoon.mesh.castShadow).toBe(false);
    expect(levels.flat().some((lod) => lod.castShadow)).toBe(false);
    expect(coat.castShadow).toBe(true);
  });

  it('is not made for somebody who throws none', () => {
    const { raccoon, coat, levels } = dressed();
    raccoon.mesh.castShadow = false;
    expect(castLight([raccoon.mesh, coat], levels)).toBeNull();
    expect(raccoon.root.children).toHaveLength(5);
  });

  it('is all let go of when he is far off, coat and light copy, and says what to put back', () => {
    const { raccoon, coat, levels } = dressed();
    const light = castLight([raccoon.mesh, coat], levels)?.[0];
    expect(throwNoShadow(raccoon.root)).toEqual(expect.arrayContaining([coat, light]));
    expect(coat.castShadow).toBe(false);
    expect(throwNoShadow(raccoon.root)).toEqual([]);
  });
});
