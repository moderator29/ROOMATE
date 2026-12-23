/**
 * The stand-in golden-hour sky and sea behind the title (Lane 39).
 *
 * Lane 38 owns the game's sea and sky; until its `SeaSky` lands this draws
 * the two in one shader each. The sky is a dome: zenith blue to a warm
 * horizon, a low sun with a wide glow, and streaks of cloud lit gold on the
 * sun's side. The sea is one plane: deep blue near, hazed to the horizon,
 * wave bands from a sum of travelling waves, a path of glitter under the sun
 * and a band of foam where it meets the wall.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, ShaderMaterial, Vector3 } from 'three';
import { SEAFRONT_COLOURS as C } from '@roomate/content';

/** Where the sun sits: straight out to sea, just above the horizon. */
export const SUN_DIRECTION = new Vector3(-0.08, 0.045, -1).normalize();

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uZenith; uniform vec3 uMid; uniform vec3 uHorizon;
uniform vec3 uSunCore; uniform vec3 uSunGlow; uniform vec3 uCloud;
uniform vec3 uSun; uniform float uTime;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, -0.02);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.16, h));
  col = mix(col, uZenith, smoothstep(0.12, 0.6, h));
  float s = max(dot(d, uSun), 0.0);
  col += uSunGlow * (pow(s, 6.0) * 0.24 + pow(s, 40.0) * 0.4);
  /* Never darker than the glow it sits in, or the sun reads as a grey disc. */
  col = mix(col, max(col, uSunCore * 1.1), smoothstep(0.9993, 0.9997, s));
  if (d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.08);
    uv.x *= 0.35;
    uv += vec2(uTime * 0.004, 0.0);
    float c = fbm(uv * 1.3) * 0.75 + fbm(uv * 5.0) * 0.25;
    float cover = smoothstep(0.52, 0.8, c) * smoothstep(0.015, 0.12, d.y) * (1.0 - smoothstep(0.35, 0.7, d.y));
    vec3 lit = mix(uCloud, uSunGlow, pow(s, 3.0) * 0.6);
    col = mix(col, lit, cover * 0.78);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const SEA_VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SEA_FRAGMENT = /* glsl */ `
uniform vec3 uDeep; uniform vec3 uNear; uniform vec3 uHaze; uniform vec3 uSky;
uniform vec3 uFoam; uniform vec3 uSunGlow; uniform vec3 uSun; uniform float uTime;
uniform float uShoreZ;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 wave(vec2 p, vec2 dir, float freq, float speed, float amp) {
  float ph = dot(p, dir) * freq + uTime * speed;
  return dir * cos(ph) * amp * freq;
}
void main() {
  vec2 p = vWorld.xz;
  vec2 g = vec2(0.0);
  g += wave(p, normalize(vec2(0.2, 1.0)), 0.21, 1.1, 0.18);
  g += wave(p, normalize(vec2(-0.5, 1.0)), 0.47, 1.7, 0.07);
  g += wave(p, normalize(vec2(0.9, 0.6)), 1.3, 2.6, 0.022);
  g += wave(p, normalize(vec2(-0.3, 0.8)), 3.1, 3.9, 0.008);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 v = normalize(cameraPosition - vWorld);
  float dist = length(vWorld.xz - cameraPosition.xz);
  float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
  vec3 water = mix(uNear, uDeep, smoothstep(10.0, 120.0, dist));
  vec3 col = mix(water, uSky, clamp(fres * 0.9 + 0.08, 0.0, 1.0));
  vec3 r = reflect(-v, n);
  float s = max(dot(r, uSun), 0.0);
  float sparkle = step(0.6, hash(floor(p * 6.0) + floor(uTime * 6.0)));
  col += uSunGlow * pow(s, 18.0) * 0.55;
  col += vec3(1.0, 0.95, 0.85) * pow(s, 420.0) * (2.0 + sparkle * 4.0);
  float shore = 1.0 - smoothstep(0.0, 2.6, uShoreZ - vWorld.z);
  float lace = smoothstep(0.55, 0.85, hash(floor(p * 3.0 + vec2(uTime * 0.6, 0.0))));
  col = mix(col, uFoam, shore * (0.55 + 0.35 * lace) * (0.6 + 0.4 * sin(uTime * 1.3 + p.x * 0.3)));
  /* Far water takes the sky's own colour, so the two meet without a line. */
  col = mix(col, mix(uHaze, uSky, smoothstep(200.0, 1100.0, dist)), smoothstep(80.0, 900.0, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function colour(hex: string): Color {
  return new Color(hex);
}

export function StandInSky(): React.JSX.Element {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: colour(C.skyZenith) },
          uMid: { value: colour(C.skyMid) },
          uHorizon: { value: colour(C.skyHorizon) },
          uSunCore: { value: colour(C.sunCore) },
          uSunGlow: { value: colour(C.sunGlow) },
          uCloud: { value: colour(C.cloud) },
          uSun: { value: SUN_DIRECTION },
          uTime: { value: 0 },
        },
      }),
    [],
  );
  useFrame((state) => {
    const time = material.uniforms['uTime'];
    if (time) time.value = state.clock.elapsedTime;
  });
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[900, 32, 16]} />
    </mesh>
  );
}

export interface StandInSeaProps {
  /** Where the water meets the wall, in world z. */
  readonly shoreZ: number;
}

export function StandInSea({ shoreZ }: StandInSeaProps): React.JSX.Element {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: SEA_VERTEX,
        fragmentShader: SEA_FRAGMENT,
        uniforms: {
          uDeep: { value: colour(C.seaDeep) },
          uNear: { value: colour(C.seaNear) },
          uHaze: { value: colour(C.seaHorizon) },
          uSky: { value: colour(C.skyHorizon) },
          uFoam: { value: colour(C.foam) },
          uSunGlow: { value: colour(C.sunGlow) },
          uSun: { value: SUN_DIRECTION },
          uTime: { value: 0 },
          uShoreZ: { value: shoreZ },
        },
      }),
    [shoreZ],
  );
  useFrame((state) => {
    const time = material.uniforms['uTime'];
    if (time) time.value = state.clock.elapsedTime;
  });
  return (
    <mesh material={material} rotation-x={-Math.PI / 2} position={[0, -0.7, shoreZ - 850]}>
      <planeGeometry args={[2400, 1700, 1, 1]} />
    </mesh>
  );
}
