/**
 * The plaza's water, as water.
 *
 * The grid's jets were white cylinders that grew and shrank: beside a
 * raccoon they read as bollards. Each jet is now a thin tapered column with
 * a bright core and clear edges, streaked by the rush of the water in it;
 * a crown that falls back off its top in a curve; and, flat on the slab
 * round the nozzle, a splash ring with ripples running out from it.
 *
 * All of it moves in the shader. The wave that walks down the grid is
 * worked out from where each jet stands, so nothing is written to the GPU
 * a frame but one number, and the whole grid is two draw calls: the jets
 * with their crowns, and the rings.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  Color,
  DoubleSide,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WATER_JETS } from '@roomate/content';

export interface WaterJetsProps {
  /** The middle of the grid, on the slab. */
  readonly x: number;
  readonly z: number;
  readonly columns: number;
  readonly rows: number;
  readonly pitch: number;
  readonly night: boolean;
}

const J = WATER_JETS;

/** The wave every part shares: 0 when a jet is resting, 1 at its height. */
const WAVE = `
uniform float uTime;
uniform float uOriginX;
uniform float uPitch;
float waveAt(float worldX) {
  float column = (worldX - uOriginX) / uPitch;
  return max(0.0, sin(uTime * ${J.waveSpeed.toFixed(2)} - column * ${J.columnLag.toFixed(2)}));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

const JET_VERTEX = `
${WAVE}
attribute float aCrown;
varying float vCrown;
varying float vUp;
varying float vRim;
varying float vWave;
varying vec2 vStreak;
void main() {
  vec4 root = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float wave = waveAt(root.x);
  float rise = ${J.rest.toFixed(2)} + wave * ${J.reach.toFixed(2)};
  vec3 p = position;
  /* The column stretches with the wave. The crown rides its top and opens as it climbs. */
  float open = smoothstep(0.05, 0.6, wave);
  if (aCrown > 0.5) {
    p.xz *= mix(0.25, 1.0, open);
    p.y = rise + (p.y - 1.0) * mix(0.3, 1.0, open) * ${J.reach.toFixed(2)} * 0.55;
  } else {
    p.y *= rise;
  }
  vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vec3 toEye = normalize(cameraPosition - world.xyz);
  vRim = abs(dot(n, toEye));
  vCrown = aCrown;
  vUp = aCrown > 0.5 ? 1.0 - uv.y : position.y;
  vWave = wave;
  vStreak = vec2(atan(position.z, position.x) * 3.0 + root.x * 3.1 + root.z * 1.7, world.y);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const JET_FRAGMENT = `
uniform float uTime;
uniform vec3 uWater;
uniform vec3 uCore;
uniform float uGlow;
varying float vCrown;
varying float vUp;
varying float vRim;
varying float vWave;
varying vec2 vStreak;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  /* Water rushing up the column, and falling down the crown. */
  float run = vCrown > 0.5 ? vStreak.y * 9.0 + uTime * 7.0 : vStreak.y * 7.0 - uTime * 9.0;
  float streak = noise(vec2(vStreak.x * 2.2, run));
  /* Facing the eye is the lit core; the edges of a column of water are clear. */
  float core = smoothstep(0.35, 1.0, vRim);
  float body = vCrown > 0.5
    ? (0.16 + 0.5 * streak) * smoothstep(0.0, 0.25, vUp) * (1.0 - smoothstep(0.7, 1.0, vUp))
    : (0.22 + 0.5 * core + 0.25 * streak) * (1.0 - 0.55 * smoothstep(0.75, 1.0, vUp));
  float alpha = clamp(body * (0.55 + 0.45 * vWave), 0.0, 0.92);
  vec3 colour = mix(uWater, uCore, clamp(core * 0.8 + streak * 0.35, 0.0, 1.0));
  gl_FragColor = vec4(colour * (1.0 + uGlow * (0.4 + core)), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const RING_VERTEX = `
${WAVE}
varying vec2 vAt;
varying float vWave;
varying float vSeed;
void main() {
  vec4 root = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vWave = waveAt(root.x);
  vSeed = hash(root.xz);
  vAt = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}`;

const RING_FRAGMENT = `
uniform float uTime;
uniform vec3 uWater;
uniform vec3 uCore;
uniform float uGlow;
varying vec2 vAt;
varying float vWave;
varying float vSeed;
void main() {
  float r = length(vAt);
  if (r > 1.0) discard;
  /* Two ripples running out from the nozzle, a beat apart, thinning as they go. */
  float rings = 0.0;
  for (int i = 0; i < 2; i++) {
    float k = fract(uTime * ${J.rippleSpeed.toFixed(2)} + vSeed + float(i) * 0.5);
    rings += smoothstep(0.07, 0.0, abs(r - k)) * (1.0 - k);
  }
  /* The splash where the crown lands: a broken white ring, there only while the jet is up. */
  float landed = smoothstep(0.09, 0.0, abs(r - 0.42)) * smoothstep(0.15, 0.7, vWave);
  float broken = 0.55 + 0.45 * sin(atan(vAt.y, vAt.x) * 11.0 + uTime * 6.0 + vSeed * 20.0);
  /* The wet sheen round the nozzle. */
  float sheen = (1.0 - smoothstep(0.0, 1.0, r)) * 0.18;
  float alpha = clamp(rings * 0.38 + landed * broken * 0.6 + sheen, 0.0, 0.85);
  vec3 colour = mix(uWater, uCore, clamp(rings * 0.6 + landed, 0.0, 1.0));
  gl_FragColor = vec4(colour * (1.0 + uGlow * 0.6), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** A tapered column of unit height and, off its top, the crown that falls back. */
function jetGeometry(): BufferGeometry {
  const column = new LatheGeometry(
    [
      new Vector2(J.base, 0),
      new Vector2(J.base * 0.8, 0.3),
      new Vector2(J.tip * 1.4, 0.8),
      new Vector2(J.tip, 0.96),
      new Vector2(0.001, 1),
    ],
    10,
  );
  /* The crown: out from the top and down in a curve, like the handle of an umbrella. */
  const curve: Vector2[] = [];
  const steps = 7;
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps;
    curve.push(new Vector2(J.tip + J.crown * Math.sin((k * Math.PI) / 2), 1 + 0.06 * k - k * k));
  }
  const crown = new LatheGeometry(curve, 10);
  const part = (geometry: BufferGeometry, value: number): BufferGeometry => {
    const count = geometry.getAttribute('position').count;
    geometry.setAttribute('aCrown', new BufferAttribute(new Float32Array(count).fill(value), 1));
    return geometry;
  };
  const merged = mergeGeometries([part(column, 0), part(crown, 1)], false);
  column.dispose();
  crown.dispose();
  return merged;
}

export function WaterJets({
  x,
  z,
  columns,
  rows,
  pitch,
  night,
}: WaterJetsProps): React.JSX.Element {
  const built = useMemo(() => {
    const count = columns * rows;
    const uniforms = {
      uTime: { value: 0 },
      uOriginX: { value: x - ((columns - 1) / 2) * pitch },
      uPitch: { value: pitch },
      uWater: { value: new Color(J.water) },
      uCore: { value: new Color(J.core) },
      uGlow: { value: 0 },
    };
    const jetMaterial = new ShaderMaterial({
      vertexShader: JET_VERTEX,
      fragmentShader: JET_FRAGMENT,
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    const ringMaterial = new ShaderMaterial({
      vertexShader: RING_VERTEX,
      fragmentShader: RING_FRAGMENT,
      uniforms,
      transparent: true,
      depthWrite: false,
    });
    const jetShape = jetGeometry();
    const ringShape = new PlaneGeometry(J.ring * 2, J.ring * 2);
    ringShape.rotateX(-Math.PI / 2);
    const jets = new InstancedMesh(jetShape, jetMaterial, count);
    const rings = new InstancedMesh(ringShape, ringMaterial, count);
    const at = new Matrix4();
    for (let i = 0; i < count; i += 1) {
      const cx = x + ((i % columns) - (columns - 1) / 2) * pitch;
      const cz = z + (Math.floor(i / columns) - (rows - 1) / 2) * pitch;
      jets.setMatrixAt(i, at.makeTranslation(cx, 0.02, cz));
      rings.setMatrixAt(i, at.makeTranslation(cx, 0.026, cz));
    }
    /* The jets rise out of the instances' own boxes: never culled by a box at rest. */
    jets.frustumCulled = false;
    rings.frustumCulled = false;
    rings.renderOrder = 1;
    jets.renderOrder = 2;
    return { jets, rings, uniforms, dispose: [jetMaterial, ringMaterial, jetShape, ringShape] };
  }, [x, z, columns, rows, pitch]);

  useEffect(() => {
    /* After dark the water is lit from the nozzles below. */
    built.uniforms.uGlow.value = night ? J.nightGlow : 0;
    built.uniforms.uWater.value.set(night ? J.waterNight : J.water);
  }, [built, night]);

  useEffect(
    () => () => {
      for (const thing of built.dispose) thing.dispose();
    },
    [built],
  );

  useFrame(({ clock }) => {
    built.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <>
      <primitive object={built.rings} />
      <primitive object={built.jets} />
    </>
  );
}
