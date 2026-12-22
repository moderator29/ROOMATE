/**
 * A cushion gives under whoever is on it. Each sitter presses at one point,
 * and the upholstery's own vertices are lowered round it, deepest under his
 * hips and easing out to nothing, so he sits in a sofa and not on a box.
 *
 * Drawn only: the seat's height, its anchors and collision never change. One
 * list for the whole page, shared by every soft piece, so nothing is worked
 * out per sofa and a room with nobody sat down pays for an empty loop.
 */

import { Vector4, type Material } from 'three';
import { REST } from '@roomate/content';

const { slots, radiusM, belowM } = REST.seat.dent;

/** x, y (the cushion's top), z in the world, and how far down it goes. */
const presses = Array.from({ length: slots }, () => new Vector4(0, 0, 0, 0));
const uniforms = { roomatePresses: { value: presses } };
const owners: (object | null)[] = presses.map(() => null);

/**
 * `who` presses `depthM` into the seat at a point, until told otherwise; 0
 * gets him up. With every slot taken the next sitter simply leaves no dent.
 */
export function pressSeat(who: object, x: number, topY: number, z: number, depthM: number): void {
  const mine = owners.indexOf(who);
  if (depthM <= 0.0005) {
    if (mine < 0) return;
    owners[mine] = null;
    presses[mine]?.setW(0);
    return;
  }
  const slot = mine >= 0 ? mine : owners.indexOf(null);
  if (slot < 0) return;
  owners[slot] = who;
  presses[slot]?.set(x, topY, z, depthM);
}

const f = (x: number): string => x.toFixed(4);

const PRESS = /* glsl */ `
  {
    vec3 roomateAt = (modelMatrix * vec4(transformed, 1.0)).xyz;
    float roomateDrop = 0.0;
    vec2 roomateTilt = vec2(0.0);
    for (int i = 0; i < ${String(slots)}; i++) {
      vec4 press = roomatePresses[i];
      if (press.w <= 0.0) continue;
      vec3 off = (roomateAt - press.xyz) / vec3(${f(radiusM)}, 1.0, ${f(radiusM)});
      float near = max(0.0, 1.0 - dot(off.xz, off.xz));
      // The cushion's top and a little under it: not the plinth, not the backrest.
      float skin = smoothstep(-${f(belowM)}, 0.0, off.y) * (1.0 - smoothstep(0.04, 0.1, off.y));
      float drop = press.w * near * near * skin;
      if (drop <= roomateDrop) continue;
      roomateDrop = drop;
      // The slope of the hollow, so the light shows it: inwards, to his hips.
      roomateTilt = -4.0 * press.w * near * skin * off.xz / ${f(radiusM)};
    }
    if (roomateDrop > 0.0) {
      transformed -= inverse(mat3(modelMatrix)) * vec3(0.0, roomateDrop, 0.0);
      #ifndef FLAT_SHADED
        vNormal = normalize(vNormal + mat3(viewMatrix) * vec3(roomateTilt.x, 0.0, roomateTilt.y));
      #endif
    }
  }
`;

/** Lets a sofa's or an armchair's own material give under a sitter. */
export function takePresses(material: Material): void {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec4 roomatePresses[${String(slots)}];`,
      )
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${PRESS}`);
  };
  material.customProgramCacheKey = () => `${key()}-pressed`;
}
