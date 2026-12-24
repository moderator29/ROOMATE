/**
 * The light inside the car after dark: the dials' own warm glow on whatever
 * is near them (his paws, the rim and the spokes, the edge of the dash), and
 * a little of the street coming down through the glass.
 *
 * The street's lamps and sky do not reach in under a roof, so at night only
 * the dials were seen, and nobody was holding the wheel. This is worked out
 * in the cabin's own materials: a lamp in the scene would be paid for by
 * every wall in the street. One car is driven at a time, so there is one.
 */

import { Color, Vector3, type MeshStandardMaterial, type Object3D } from 'three';
import { DRIVER_NIGHT } from '@roomate/content';

const AT = { value: new Vector3() };
const LEVEL = { value: 0 };

const three = ({ r, g, b }: Color, by: number): string =>
  `vec3(${[r, g, b].map((v) => (v * by).toFixed(4)).join(', ')})`;

const { dials, street, reachM, leastPaint } = DRIVER_NIGHT;

/* The rim stands between him and the dials, so the side he sees is lit by what comes round it. */
const GLOW = `
#include <emissivemap_fragment>
if (cabinLevel > 0.0) {
  vec3 cabinWay = (viewMatrix * vec4(cabinAt, 1.0)).xyz + vViewPosition;
  float cabinFar = length(cabinWay);
  float cabinFacing = 0.55 + 0.45 * dot(normal, cabinWay / max(cabinFar, 0.001));
  float cabinUp = 0.35 + 0.65 * max(0.0, dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
  float cabinNear = 1.0 / (1.0 + pow(cabinFar / ${reachM.toFixed(3)}, 2.0));
  float cabinIn = 1.0 - smoothstep(1.2, 2.0, cabinFar);
  totalEmissiveRadiance += (diffuseColor.rgb + ${leastPaint.toFixed(3)}) * cabinLevel * cabinIn *
    (${three(new Color(dials.colour), dials.strength)} * cabinNear * cabinFacing +
     ${three(new Color(street.colour), street.strength)} * cabinUp);
}
`;

/** Has this material take the cabin's light. Whatever it already draws stays. */
export function lightInside(material: MeshStandardMaterial): void {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.uniforms['cabinAt'] = AT;
    shader.uniforms['cabinLevel'] = LEVEL;
    shader.fragmentShader = `uniform vec3 cabinAt;\nuniform float cabinLevel;\n${shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      GLOW,
    )}`;
  };
  material.customProgramCacheKey = () => `${key()}-cabin-glow`;
}

/** Where the dials are now and how bright, 0 to 1. Once a frame, by the car being driven. */
export function glowFrom(face: Object3D, level: number): void {
  LEVEL.value = level;
  if (level <= 0) return;
  face.updateWorldMatrix(true, false);
  face.localToWorld(AT.value.set(...dials.at));
}

/** The engine off and nobody in it. */
export function glowOut(): void {
  LEVEL.value = 0;
}
