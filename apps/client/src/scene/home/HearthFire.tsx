/**
 * The fire in a loft hearth: soft layered flame, sparks going up the flue
 * and the light it throws on its own slab, moving with it.
 *
 * Three sheets stood one behind another carry a noise that climbs, narrower
 * and yellower towards the heart, so from any side the edges are soft and
 * no two moments are the same shape. The sparks and the hearth's glow are in
 * the same mesh and the same shader, told apart by an attribute: one draw.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  ShaderMaterial,
} from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { OPEN } from '../props/kinds/loft/hearth.ts';

const SPARKS = 14;
/** What a quad is, for the shader. */
const FLAME = 0;
const SPARK = 1;
const GLOW = 2;

const VERTEX = /* glsl */ `
attribute vec4 aKind; // what it is, a seed, its depth in the fire 0..1, unused
uniform float uTime;
varying vec2 vUv;
varying vec3 vKind;
void main() {
  vUv = uv;
  vKind = aKind.xyz;
  vec3 p = position;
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

function fireGeometry(depth: number): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const kinds: number[] = [];
  const quad = (
    corners: readonly (readonly [number, number, number])[],
    kind: number,
    seed: number,
    deep: number,
  ): void => {
    const uv = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(...(corners[i] ?? [0, 0, 0]));
      uvs.push(...(uv[i] ?? [0, 0]));
      kinds.push(kind, seed, deep, 0);
    }
  };
  const front = depth / 2;
  const half = OPEN.w * 0.4;
  const top = OPEN.floor + 0.05 + OPEN.h * 0.86;
  for (const [z, seed, deep, turn] of [
    [front - 0.25, 0.13, 0, 0],
    [front - 0.17, 0.57, 0.5, 0.22],
    [front - 0.11, 0.91, 1, -0.16],
  ] as const) {
    const w = half * (1 - deep * 0.24);
    const dz = Math.sin(turn) * w;
    const tall = top - deep * 0.14;
    quad(
      [
        [-w, OPEN.floor + 0.05, z - dz],
        [w, OPEN.floor + 0.05, z + dz],
        [w, tall, z + dz],
        [-w, tall, z - dz],
      ],
      FLAME,
      seed,
      deep,
    );
  }
  for (let i = 0; i < SPARKS; i += 1) {
    const seed = (i * 0.618) % 1;
    const x = (seed - 0.5) * half * 1.3;
    const r = 0.007 + (i % 3) * 0.002;
    const z = front - 0.12;
    const y = 0.2;
    quad(
      [
        [x - r, y - r, z],
        [x + r, y - r, z],
        [x + r, y + r, z],
        [x - r, y + r, z],
      ],
      SPARK,
      seed,
      0,
    );
  }
  /* On the slab, and out over the boards in front of it. */
  quad(
    [
      [-1.35, 0.066, front + 1.25],
      [1.35, 0.066, front + 1.25],
      [1.35, 0.066, front - 0.75],
      [-1.35, 0.066, front - 0.75],
    ],
    GLOW,
    0,
    0,
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setAttribute('aKind', new BufferAttribute(new Float32Array(kinds), 4));
  return geometry;
}

export function HearthFire({ hearth }: { readonly hearth: InteriorObjectDef }): React.JSX.Element {
  const geometry = useMemo(() => fireGeometry(hearth.depth), [hearth.depth]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(({ clock }) => {
    const time = material.uniforms['uTime'];
    if (time !== undefined) time.value = clock.elapsedTime;
  });
  return (
    <mesh
      name="hearth-fire"
      geometry={geometry}
      material={material}
      position={[hearth.x, hearth.elevation ?? 0, hearth.z]}
      rotation-y={(hearth.rotation * Math.PI) / 180}
      renderOrder={5}
    />
  );
}
