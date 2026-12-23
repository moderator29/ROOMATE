/**
 * Every piece of modelled furniture drawn by the same few shaders.
 *
 * The models come from many hands, and their materials differ in small ways:
 * one has no bumps, one is one-sided, one carries tangents, one is called
 * physical for a shine nobody sees. To the graphics card each difference is
 * a shader of its own, and sixty-five models asked for some forty, built one
 * after another as the player walked (23 December). Here what is missing is
 * filled in with a plain picture that changes nothing, so a home wears
 * five kinds: solid, soft to sit on, glowing, leaf and glass. `HouseShaders.tsx` has them built
 * before the door opens.
 */

import {
  BackSide,
  DataTexture,
  DoubleSide,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three';

function plain(red: number, green: number, blue: number): Texture {
  const picture = new DataTexture(new Uint8Array([red, green, blue, 255]), 1, 1);
  picture.needsUpdate = true;
  return picture;
}

/** One dot each: white, which multiplies by one, and a surface with no bumps. */
const WHITE = plain(255, 255, 255);
const FLAT = plain(128, 128, 255);

/** A leaf is there or not: blended, it was sorted wrongly against its neighbours and drawn twice. */
const LEAF_EDGE = 0.4;

const made = new WeakMap<MeshStandardMaterial, MeshStandardMaterial>();
/** Those whose bumps already read the other way up, as they must once the tangents are gone. */
const turned = new WeakSet<MeshStandardMaterial>();

/** The material in the family's terms: the same one with its gaps filled, or a plain copy of a physical one. */
export function houseMaterial(from: MeshStandardMaterial): MeshStandardMaterial {
  const known = made.get(from);
  if (known !== undefined) return known;
  const own =
    from instanceof MeshPhysicalMaterial
      ? MeshStandardMaterial.prototype.copy.call(new MeshStandardMaterial(), from)
      : from;
  made.set(from, own);
  made.set(own, own);
  const cutOut = own.map !== null && (own.transparent || own.alphaTest > 0);
  own.map ??= WHITE;
  own.normalMap ??= FLAT;
  own.roughnessMap ??= WHITE;
  own.metalnessMap ??= WHITE;
  if (own.side !== DoubleSide) {
    /* It keeps throwing its shadow from its far side, as a one-sided thing does. */
    own.shadowSide = BackSide;
    own.side = DoubleSide;
  }
  if (cutOut) {
    own.transparent = false;
    own.depthWrite = true;
    own.alphaTest = LEAF_EDGE;
  }
  /* Glass in one draw: its back first and then its front was two shaders for one pane. */
  own.forceSinglePass = true;
  return own;
}

/** Brings a loaded model into the family, once, before anything else is done to its materials. */
export function joinHouse(model: Object3D): void {
  model.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const mesh = child as Mesh;
    const tangents = mesh.geometry.hasAttribute('tangent');
    const own = (material: Material): Material => {
      if (!(material instanceof MeshStandardMaterial)) return material;
      const joined = houseMaterial(material);
      if (tangents && !turned.has(joined)) {
        turned.add(joined);
        /* Without tangents the slope is worked out from the picture, which runs downwards. */
        joined.normalScale.y *= -1;
      }
      return joined;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
    if (tangents) mesh.geometry.deleteAttribute('tangent');
  });
}
