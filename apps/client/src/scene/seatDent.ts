/**
 * The cushion gives under whoever sits on it.
 *
 * A sofa that keeps its shape under a raccoon reads as a picture of him laid
 * over a picture of it. So the upholstery's own material knows where he
 * presses (his hips, both thighs, his back, a resting paw): it is pushed in
 * there and puffs up round the edge, takes the light off that new shape, and
 * is darkened where he touches it.
 *
 * It costs one shader variant for upholstery, compiled with the furniture,
 * and nothing drawn: no mesh, no texture, no pass. With nobody sat down the
 * shader skips all of it (`uSeatCount` is nought).
 */

import { Vector4, type Material } from 'three';
import { REST } from '@roomate/content';

/** How many places can be pressed at once: three sitters' worth. */
const MOST = 15;

/** One place he presses, in the world. */
export interface SeatSpot {
  x: number;
  y: number;
  z: number;
  /** Metres across it is felt, and how deep. */
  radius: number;
  depth: number;
  /** How much of the light it takes, 0 to 1. */
  shade: number;
}

export function createSpots(count: number): SeatSpot[] {
  return Array.from({ length: count }, () => ({
    x: 0,
    y: 0,
    z: 0,
    radius: 0.1,
    depth: 0,
    shade: 0,
  }));
}

const uniforms = {
  uSeatCount: { value: 0 },
  uSeatAt: { value: Array.from({ length: MOST }, () => new Vector4(0, -100, 0, 1)) },
  uSeatHow: { value: Array.from({ length: MOST }, () => new Vector4()) },
};

const pressing = new Map<object, readonly SeatSpot[]>();

function write(): void {
  let count = 0;
  for (const spots of pressing.values()) {
    for (const spot of spots) {
      const at = uniforms.uSeatAt.value[count];
      const how = uniforms.uSeatHow.value[count];
      if (at === undefined || how === undefined) break;
      if (spot.depth <= 0 && spot.shade <= 0) continue;
      at.set(spot.x, spot.y, spot.z, spot.radius);
      how.set(spot.depth, spot.shade, 0, 0);
      count += 1;
    }
  }
  uniforms.uSeatCount.value = count;
}

/** `who` presses on these spots until told otherwise. The array is read, not kept in step: call it every frame. */
export function pressSeat(who: object, spots: readonly SeatSpot[]): void {
  pressing.set(who, spots);
  write();
}

/** `who` is off it: it comes back up. */
export function leaveSeat(who: object): void {
  if (pressing.delete(who)) write();
}

/** How many spots are being pressed: for tests and the read-out. */
export function pressedSpots(): number {
  return uniforms.uSeatCount.value;
}

const HEAD = /* glsl */ `
uniform int uSeatCount;
uniform vec4 uSeatAt[${String(MOST)}];
uniform vec4 uSeatHow[${String(MOST)}];
varying vec3 vSeatAt;
/* In the middle it goes down; round the edge what was pushed out stands up. */
float seatPush(vec3 at) {
  float push = 0.0;
  for (int i = 0; i < uSeatCount; i++) {
    float q = distance(at, uSeatAt[i].xyz) / uSeatAt[i].w;
    push += uSeatHow[i].x * (exp(-q * q * 2.0) - ${REST.seat.dent.puff.toFixed(3)} * exp(-(q - 1.5) * (q - 1.5) * 5.0));
  }
  return push;
}
`;

const VERTEX = /* glsl */ `
vSeatAt = (modelMatrix * vec4(transformed, 1.0)).xyz;
if (uSeatCount > 0) {
  mat3 toRoom = mat3(modelMatrix);
  mat3 back = inverse(toRoom);
  vec3 out3 = normalize(transpose(back) * normal);
  transformed -= back * (out3 * seatPush(vSeatAt));
}
`;

const SHADE = /* glsl */ `
if (uSeatCount > 0) {
  float open = 1.0;
  for (int i = 0; i < uSeatCount; i++) {
    float q = distance(vSeatAt, uSeatAt[i].xyz) / uSeatAt[i].w;
    /* All of it under him, and gone a hand's width past his edge. */
    float past = max(0.0, q - 0.75);
    open *= 1.0 - uSeatHow[i].y * exp(-past * past * 6.0);
  }
  diffuseColor.rgb *= max(open, ${(1 - REST.seat.dent.shadeMost).toFixed(3)});
}
`;

const NORMAL = /* glsl */ `
if (uSeatCount > 0) {
  const float e = 0.012;
  float here = seatPush(vSeatAt);
  vec3 slope = vec3(
    seatPush(vSeatAt + vec3(e, 0.0, 0.0)) - here,
    seatPush(vSeatAt + vec3(0.0, e, 0.0)) - here,
    seatPush(vSeatAt + vec3(0.0, 0.0, e)) - here
  ) / e;
  vec3 seen = (viewMatrix * vec4(slope, 0.0)).xyz;
  normal = normalize(normal + seen - normal * dot(seen, normal));
}
`;

const taken = new WeakSet<Material>();

/** Makes an upholstery material one that can be sat on. Whatever it already does is kept. */
export function takeSeat(material: Material): void {
  if (taken.has(material)) return;
  taken.add(material);
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SHADE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMAL}`);
  };
  material.customProgramCacheKey = () => `${key()}-seat`;
}
