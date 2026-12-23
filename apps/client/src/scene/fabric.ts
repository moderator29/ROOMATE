/**
 * Cloth that reads as cloth (`FABRICS` in content): a knit's ribs and rows,
 * denim's twill and fade, a puffer's quilted baffles and sheen, leather's
 * grain. The pattern is worked out in the garment's own space, so it moves
 * with the garment, and drawn as a bump on the shading normal and a little
 * darkness in its own hollows. One material per colour and fabric, shared
 * by every raccoon wearing it, as `matte` was.
 */

import { Color, MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three';
import { FABRICS, type FabricKind } from '@roomate/content';

const n = (value: number): string => value.toFixed(4);

/** The fabric's height at a point in garment space, metres scaled by `s`. 0 to 1. */
const PATTERN: Readonly<Record<FabricKind, string>> = {
  cotton: 'float h = 0.5 + 0.25 * sin(q.x * 6.2832) * sin(q.y * 6.2832);',
  /* Ribs running down, rows of stitches across them: a knit's V in two waves. */
  knit: `float around = atan(p.x, p.z) * 9.0;
  float rib = 0.5 + 0.5 * cos(around * 6.2832);
  float row = 0.5 + 0.5 * cos((q.y * 1.6 + abs(fract(around) - 0.5) * 0.9) * 6.2832);
  float h = rib * 0.65 + row * 0.35 * rib;`,
  /* Twill: fine diagonals, and long faded streaks down the leg. */
  denim: `float h = 0.5 + 0.5 * sin((q.y + q.x * 0.9 + q.z * 0.9) * 6.2832);
  h = mix(h, fabricNoise(vec3(p.x * 40.0, p.y * 3.0, p.z * 40.0)), 0.35);`,
  /* Quilted baffles round the body: each a soft roll, pinched at its seam. */
  puffer: `float band = fract(q.y);
  float h = pow(max(sin(band * 3.1416), 0.0), 0.6);`,
  /* Grain: small cells pressed into the hide. */
  leather: `float h = fabricNoise(q) * 0.7 + fabricNoise(q * 2.3) * 0.3;
  h = smoothstep(0.25, 0.75, h);`,
  nylon: 'float h = 0.5 + 0.5 * sin(q.x * 6.2832) * cos(q.z * 6.2832);',
};

const NOISE = /* glsl */ `
float fabricHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float fabricNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(fabricHash(i), fabricHash(i + vec3(1, 0, 0)), f.x),
        mix(fabricHash(i + vec3(0, 1, 0)), fabricHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(fabricHash(i + vec3(0, 0, 1)), fabricHash(i + vec3(1, 0, 1)), f.x),
        mix(fabricHash(i + vec3(0, 1, 1)), fabricHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
`;

function patch(kind: FabricKind): (shader: WebGLProgramParametersWithUniforms) => void {
  const f = FABRICS[kind];
  return (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFabric;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFabric = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFabric;\n${NOISE}`)
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  vec3 p = vFabric;
  vec3 q = p * ${n(f.scale)};
  ${PATTERN[kind]}
  // The bump from the pattern's slope on screen, as a bump map does it.
  vec3 sx = dFdx(-vViewPosition);
  vec3 sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal);
  vec3 r2 = cross(normal, sx);
  float det = dot(sx, r1) * faceDirection;
  float depth = ${n(f.bump)} * 0.004;
  vec3 grad = sign(det) * (dFdx(h) * depth * r1 + dFdy(h) * depth * r2);
  normal = normalize(abs(det) * normal - grad);
  diffuseColor.rgb *= 1.0 - ${n(f.shade)} * (1.0 - h);
}`,
      );
    if (f.sheen > 0) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  totalEmissiveRadiance += diffuseColor.rgb * pow(edge, 3.0) * ${n(f.sheen)};
}`,
      );
    }
  };
}

const made = new Map<string, MeshStandardMaterial>();

/** The material for this colour in this fabric, made on first use and shared. */
export function fabric(colour: string, kind: FabricKind): MeshStandardMaterial {
  const key = `${kind}:${colour}`;
  const found = made.get(key);
  if (found !== undefined) return found;
  const material = new MeshStandardMaterial({
    color: new Color(colour),
    roughness: FABRICS[kind].roughness,
    metalness: 0,
  });
  material.onBeforeCompile = patch(kind);
  material.customProgramCacheKey = () => `roomate-fabric-${kind}`;
  made.set(key, material);
  return material;
}

/** A skinned garment's own material in its fabric: vertex colours carry its colourway. */
export function fabricVertexColours(kind: FabricKind): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: FABRICS[kind].roughness,
    metalness: 0,
  });
  material.onBeforeCompile = patch(kind);
  material.customProgramCacheKey = () => `roomate-fabric-${kind}`;
  return material;
}
