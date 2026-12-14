import { describe, expect, it } from 'vitest';
import {
  BoxGeometry,
  CompressedTexture,
  DataTexture,
  DirectionalLight,
  FloatType,
  InstancedMesh,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Texture,
} from 'three';
import { sceneCost, textureBytes } from './sceneCost.ts';

/** A stand-in for a decoded image: only its size is read. */
function image(width: number, height: number): HTMLImageElement {
  return { width, height } as unknown as HTMLImageElement;
}

function imageTexture(width: number, height: number): Texture {
  return new Texture(image(width, height));
}

describe('textureBytes', () => {
  it('prices an 8-bit RGBA image with its mip chain at four bytes a texel plus a third', () => {
    expect(textureBytes(imageTexture(1024, 1024))).toBe(Math.round((1024 * 1024 * 4 * 4) / 3));
  });

  it('leaves the third off when the texture is not mipmapped', () => {
    const texture = imageTexture(512, 256);
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    expect(textureBytes(texture)).toBe(512 * 256 * 4);
  });

  it('prices a float data texture at sixteen bytes a texel', () => {
    const texture = new DataTexture(new Float32Array(64 * 64 * 4), 64, 64, RGBAFormat, FloatType);
    expect(textureBytes(texture)).toBe(64 * 64 * 16);
  });

  it('counts a compressed texture by the bytes of its levels, as stored', () => {
    const levels = [
      { data: new Uint8Array(4096), width: 64, height: 64 },
      { data: new Uint8Array(1024), width: 32, height: 32 },
    ];
    const texture = new CompressedTexture(levels, 64, 64);
    expect(textureBytes(texture)).toBe(5120);
  });

  it('adds the six faces of a cube map', () => {
    const faces = Array.from({ length: 6 }, () => image(16, 16));
    const texture = new Texture(faces as unknown as HTMLImageElement);
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    expect(textureBytes(texture)).toBe(6 * 16 * 16 * 4);
  });
});

describe('sceneCost', () => {
  it('counts a shared texture, geometry and material once however many meshes use them', () => {
    const scene = new Scene();
    const map = imageTexture(256, 256);
    const material = new MeshStandardMaterial({ map, normalMap: map });
    const geometry = new BoxGeometry();
    scene.add(new Mesh(geometry, material), new Mesh(geometry, material));
    const cost = sceneCost(scene);
    expect(cost.meshes).toBe(2);
    expect(cost.materials).toBe(1);
    expect(cost.textures).toBe(1);
    expect(cost.textureBytes).toBe(textureBytes(map));
    expect(cost.geometries).toBe(1);
    const box = geometry.attributes;
    const expected =
      (box['position']?.array.byteLength ?? 0) +
      (box['normal']?.array.byteLength ?? 0) +
      (box['uv']?.array.byteLength ?? 0) +
      (geometry.index?.array.byteLength ?? 0);
    expect(cost.geometryBytes).toBe(expected);
  });

  it('finds a texture in a shader uniform and in the scene background', () => {
    const scene = new Scene();
    const sky = imageTexture(128, 128);
    const ramp = imageTexture(64, 1);
    scene.background = sky;
    scene.add(
      new Mesh(new BoxGeometry(), new ShaderMaterial({ uniforms: { ramp: { value: ramp } } })),
    );
    expect(sceneCost(scene).textures).toBe(2);
  });

  it('adds an instanced mesh its copies and its instance buffer', () => {
    const scene = new Scene();
    const many = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 100);
    scene.add(many);
    const cost = sceneCost(scene);
    expect(cost.instancedMeshes).toBe(1);
    expect(cost.instances).toBe(100);
    expect(cost.geometryBytes).toBeGreaterThanOrEqual(100 * 16 * 4);
  });

  it('prices the shadow map of a light that casts, and only that one', () => {
    const scene = new Scene();
    const sun = new DirectionalLight();
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun, new DirectionalLight());
    const cost = sceneCost(scene);
    expect(cost.lights).toBe(2);
    expect(cost.shadowLights).toBe(1);
    expect(cost.shadowMapBytes).toBe(1024 * 1024 * 8);
  });

  it('leaves out what is hidden: a hidden object was never uploaded', () => {
    const scene = new Scene();
    const hidden = new Mesh(
      new BoxGeometry(),
      new MeshStandardMaterial({ map: imageTexture(512, 512) }),
    );
    hidden.visible = false;
    scene.add(hidden);
    const cost = sceneCost(scene);
    expect(cost.meshes).toBe(0);
    expect(cost.textureBytes).toBe(0);
  });

  it('names the heaviest meshes first, copies counted', () => {
    const scene = new Scene();
    const crowd = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 50);
    crowd.name = 'crowd';
    const sofa = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ name: 'sofa-fabric' }));
    scene.add(sofa, crowd);
    const [first, second] = sceneCost(scene).heaviest;
    expect(first).toEqual({ label: 'crowd', triangles: 12 * 50, copies: 50 });
    expect(second).toEqual({ label: 'Mesh (sofa-fabric)', triangles: 12, copies: 1 });
  });

  it('describes an unnamed mesh by what it is made of', () => {
    const scene = new Scene();
    scene.add(new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: 0xff0000 })));
    expect(sceneCost(scene).heaviest[0]?.label).toBe(
      'Mesh (BoxGeometry, MeshStandardMaterial #ff0000)',
    );
  });
});
