/**
 * Fur on his two arms, for a lens a forearm's length away.
 *
 * On the street a raccoon's fur is painted on his skin, and that is enough.
 * From the driver's seat it read as bare skin. So the arms are drawn in a few
 * layers, each a little further out, and every layer keeps only the hairs
 * that reach it: one mesh, one draw, his own colours. Toward the paw it is
 * shorter and darker, as a raccoon's is. A sleeve has none.
 */

import { BufferAttribute, type BufferGeometry, type MeshStandardMaterial } from 'three';
import { DRIVER_PAWS } from '@roomate/content';
import { COVER } from './pawFingers.ts';

/** Lay the layers: the same skin over again, each knowing how far out it is, 0 to 1. */
export function layFur(geometry: BufferGeometry, cover: readonly number[]): void {
  const { layers } = DRIVER_PAWS.fur;
  const index = geometry.getIndex();
  if (index === null) return;
  const hairy = (corner: number): boolean => cover[corner] === COVER.fur;
  const count = geometry.getAttribute('position').count;
  const skin = Array.from(index.array);
  const furred: number[] = [];
  for (let t = 0; t < skin.length; t += 3) {
    const corners = skin.slice(t, t + 3);
    if (corners.every(hairy)) furred.push(...corners);
  }
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const from = attribute.array;
    const out = from.slice(0, 0).constructor as new (length: number) => typeof from;
    const made = new out(from.length * layers);
    for (let layer = 0; layer < layers; layer += 1) made.set(from, layer * from.length);
    geometry.setAttribute(name, new BufferAttribute(made, attribute.itemSize));
  }
  const out = new Float32Array(count * layers);
  const all = [...skin];
  for (let layer = 1; layer < layers; layer += 1) {
    out.fill(layer / (layers - 1), layer * count, (layer + 1) * count);
    for (const corner of furred) all.push(corner + layer * count);
  }
  geometry.setAttribute('furOut', new BufferAttribute(out, 1));
  const covers = new Float32Array(count * layers);
  for (let i = 0; i < covers.length; i += 1) covers[i] = cover[i % count] ?? COVER.fur;
  geometry.setAttribute('furCover', new BufferAttribute(covers, 1));
  geometry.setIndex(all);
}

const VERTEX = `
attribute float furOut;
attribute float furCover;
uniform float furLong;
uniform float furScale;
varying vec3 vFurAt;
varying vec3 vFurWay;
varying vec3 vFur;
`;

/* `skinWeight.x` is the paw's share of a corner (`pawMesh.ts`), and +y runs to the fingers. */
const GROW = `
vFurAt = position * furScale;
vFurWay = normal;
vFur = vec3(furOut, skinWeight.x, furCover);
float furHere = furLong * mix(1.0, PAW_SHARE, smoothstep(0.3, 0.9, skinWeight.x)) * furOut;
transformed += normal * furHere + vec3(0.0, 1.0, 0.0) * furHere * furOut * 1.1;
`;

const FRAGMENT = `
varying vec3 vFurAt;
varying vec3 vFurWay;
varying vec3 vFur;
float furHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float furTuft(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(furHash(i), furHash(i + vec3(1, 0, 0)), f.x),
        mix(furHash(i + vec3(0, 1, 0)), furHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(furHash(i + vec3(0, 0, 1)), furHash(i + vec3(1, 0, 1)), f.x),
        mix(furHash(i + vec3(0, 1, 1)), furHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

const SHADE = `
if (vFur.z < 1.0) {
  /* The clumps lie along the arm. */
  float tuft = furTuft(vFurAt * vec3(260.0, 42.0, 260.0));
  vec3 cell = vFurAt * vec3(900.0, 620.0, 900.0);
  float hair = furHash(floor(cell));
  vec3 off = fract(cell) - 0.5;
  vec3 way = normalize(vFurWay);
  off -= way * dot(off, way);
  if (vFur.x > 0.0 && (hair * (0.55 + 0.7 * tuft) < vFur.x * 0.85 || length(off) > 0.62 - 0.4 * vFur.x))
    discard;
  float paw = smoothstep(0.15, 0.85, vFur.y);
  vec3 fur = diffuseColor.rgb * mix(0.5, 1.12, vFur.x) * (0.72 + 0.5 * tuft);
  fur = mix(fur, fur * vec3(0.3, 0.27, 0.28), paw);
  /* Where it runs in under a cuff it goes over to the cloth softly. */
  diffuseColor.rgb = mix(fur, diffuseColor.rgb, vFur.z);
} else if (vFur.z > 2.5) {
  diffuseColor.rgb = vec3(0.2, 0.17, 0.15);
} else if (vFur.z > 1.5) {
  /* Dark bare skin, a little lighter in the creases of its own grain. */
  diffuseColor.rgb = vec3(0.02, 0.0155, 0.015) * (0.8 + 0.5 * furTuft(vFurAt * 420.0));
}
`;

/** His skin's own material, taught to draw the layers. `scale` turns the model's units into metres. */
export function growFur(material: MeshStandardMaterial, scale: number): void {
  const { longM, pawShare } = DRIVER_PAWS.fur;
  material.onBeforeCompile = (shader) => {
    shader.uniforms['furLong'] = { value: longM / scale };
    shader.uniforms['furScale'] = { value: scale };
    shader.vertexShader =
      VERTEX +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${GROW.replace('PAW_SHARE', pawShare.toFixed(3))}`,
      );
    shader.fragmentShader =
      FRAGMENT +
      shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${SHADE}`);
  };
  material.customProgramCacheKey = () => 'driver-paws-fur';
}
