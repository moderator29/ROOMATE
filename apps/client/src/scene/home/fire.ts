/**
 * Everything that burns or steams in a home, in one shader: a hearth's
 * flame and sparks and the light on its slab, the gas under a pan, and what
 * comes off the pan. A quad says which of them it is by an attribute, so
 * they cost one draw a place and one shader between them.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  ShaderMaterial,
} from 'three';

/** What a quad is, for the shader. */
export const FLAME = 0;
export const SPARK = 1;
export const GLOW = 2;
export const GAS = 3;
export const STEAM = 4;

const VERTEX = /* glsl */ `
attribute vec4 aKind; // what it is, a seed, its depth in the fire 0..1, a puff's size
uniform float uTime;
varying vec2 vUv;
varying vec3 vKind;
void main() {
  vUv = uv;
  vKind = aKind.xyz;
  vec3 p = position;
  if (aKind.x > 3.5) {
    /* Steam: each puff climbs, widens about its own middle and is gone. */
    float life = fract(uTime * (0.2 + 0.07 * fract(aKind.y * 5.3)) + aKind.y);
    vec2 out2 = (uv - 0.5) * aKind.w * (0.5 + 2.1 * life);
    vec4 middle = modelViewMatrix * vec4(p, 1.0);
    middle.y += life * 0.42;
    middle.x += sin(uTime * 0.9 + aKind.y * 31.0 + life * 3.0) * 0.045 * life;
    middle.xy += out2;
    vKind.z = life;
    gl_Position = projectionMatrix * middle;
    return;
  }
  if (aKind.x > 0.5 && aKind.x < 1.5) {
    float life = fract(uTime * (0.22 + 0.16 * fract(aKind.y * 7.7)) + aKind.y);
    p.y += life * 0.78;
    p.x += sin(uTime * 2.3 + aKind.y * 40.0) * 0.05 * life + (fract(aKind.y * 3.3) - 0.5) * 0.3 * life;
    vKind.z = life;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying vec3 vKind;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 3.7) * 0.3 + noise(p * 4.3 + 9.1) * 0.15; }
void main() {
  if (vKind.x > 3.5) {
    float r = length((vUv - 0.5) * 2.0);
    float wisp = 0.45 + 0.9 * fbm(vUv * 2.2 + vec2(vKind.y * 17.0, -uTime * 0.35));
    float s = smoothstep(1.0, 0.1, r) * wisp * smoothstep(0.0, 0.16, vKind.z) * pow(max(1.0 - vKind.z, 0.0), 1.5);
    gl_FragColor = vec4(vec3(0.24, 0.225, 0.2) * s, 1.0);
    return;
  }
  if (vKind.x > 2.5) {
    float tongue = 0.72 + 0.28 * noise(vec2(uTime * 9.0, vKind.y * 23.0));
    float across = abs(vUv.x - 0.5) * 2.0;
    float body = (1.0 - across * across) * tongue - vUv.y;
    float s = smoothstep(0.0, 0.22, body);
    vec3 c = mix(vec3(0.1, 0.34, 1.1), vec3(0.95, 0.5, 0.16), smoothstep(0.55, 0.95, vUv.y));
    gl_FragColor = vec4(c * s * 0.95, 1.0);
    return;
  }
  if (vKind.x > 1.5) {
    float r = length((vUv - 0.5) * 2.0);
    float beat = 0.82 + 0.18 * noise(vec2(uTime * 5.0, 2.0)) ;
    float g = pow(max(0.0, 1.0 - r), 1.8) * beat;
    gl_FragColor = vec4(vec3(1.0, 0.36, 0.09) * g * 0.85, 1.0);
    return;
  }
  if (vKind.x > 0.5) {
    float r = length((vUv - 0.5) * 2.0);
    float s = smoothstep(1.0, 0.0, r) * (1.0 - vKind.z) * smoothstep(0.0, 0.08, vKind.z);
    gl_FragColor = vec4(vec3(2.6, 1.05, 0.3) * s, 1.0);
    return;
  }
  float deep = vKind.z;
  float across = (vUv.x - 0.5) * 2.0;
  float climb = uTime * (1.15 + deep * 0.5);
  float warp = fbm(vec2(vUv.x * 3.0 + vKind.y * 9.0, vUv.y * 1.7 - climb));
  across += (warp - 0.5) * 1.1 * vUv.y;
  /* Three or four tongues, each with a height of its own that comes and goes. */
  float tongues = noise(vec2(across * 3.1 + vKind.y * 13.0, uTime * 1.1 + vKind.y));
  float tall = (1.0 - across * across) * (0.16 + 0.95 * tongues) * (1.0 - 0.22 * deep);
  float body = tall - vUv.y + (warp - 0.5) * 0.62;
  float soft = smoothstep(0.0, 0.2, body) * smoothstep(0.0, 0.1, vUv.y + 0.04);
  vec3 edge = vec3(0.62, 0.07, 0.004);
  vec3 mid = vec3(1.02, 0.25, 0.015);
  vec3 heart = vec3(1.25, 0.56, 0.07);
  vec3 c = mix(edge, mid, smoothstep(0.05, 0.32, body));
  c = mix(c, heart, smoothstep(0.34, 0.75, body + deep * 0.12));
  gl_FragColor = vec4(c * soft * (0.62 + 0.25 * deep), 1.0);
}`;

/** The one material every fire in a home is drawn with: the hearth, the gas under a pan, the steam over it. */
export function fireMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
}

type Corner = readonly [number, number, number];

/** Quads for `fireMaterial`, each saying what it is. */
export class FireQuads {
  private readonly positions: number[] = [];
  private readonly uvs: number[] = [];
  private readonly kinds: number[] = [];

  add(corners: readonly Corner[], kind: number, seed: number, deep = 0, size = 0): void {
    const uv = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.positions.push(...(corners[i] ?? [0, 0, 0]));
      this.uvs.push(...(uv[i] ?? [0, 0]));
      this.kinds.push(kind, seed, deep, size);
    }
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    const put = (name: string, from: number[], size: number): void => {
      geometry.setAttribute(name, new BufferAttribute(new Float32Array(from), size));
    };
    put('position', this.positions, 3);
    put('uv', this.uvs, 2);
    put('aKind', this.kinds, 4);
    return geometry;
  }
}
