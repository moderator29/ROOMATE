/**
 * The lake. One flat sheet under the whole basin: the land stands above it,
 * so the shore is wherever the ground goes under.
 *
 * It is a real mirror. The park's big shapes (the sky, the trees, the
 * boathouse, the bandstand, the towers and the tubs) are drawn once more
 * from under the water, small, and the ripples bend that picture. Only
 * things on `REFLECTED` are in it, so the second look costs a handful of
 * calls, and it reuses the frame's shadows rather than drawing them again.
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Color,
  DataTexture,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  type Object3D,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { GREEN_COLOURS, GREEN_PLAN, GREEN_TUBS, greenPoint } from '@roomate/content';
import { drawingHeld } from '../../perf/worldLoad.ts';
import { makeDetailNormals } from '../sea/detailNormals.ts';
import { seaSkyAt } from '../sea/seaSkyState.ts';
import { DUCK_COUNT, ducksAt, HOLE, queueAt, shoreAt, tubAt } from './greenPlan.ts';

/** The layer the mirror sees. */
export const REFLECTED = 3;

/** The name of the group everything in the mirror stands under. */
export const MIRRORED = 'green-mirrored';

/** Puts a thing, and all it is made of, in the lake's mirror. */
export function reflect(root: Object3D): void {
  root.traverse((o) => {
    o.layers.enable(REFLECTED);
  });
}

const LEVEL = GREEN_PLAN.water.level;
const ICE_SKY = new Color();
const AREA = { minX: -64, minZ: -64, size: 124 } as const;
const WAKES = GREEN_TUBS.length + DUCK_COUNT;

/** Metres from the shore as a small picture the shader can read: 0 at 1 m inland, 1 at 11 m out. */
function depthTexture(): DataTexture {
  const n = 192;
  const data = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = AREA.minX + ((i + 0.5) / n) * AREA.size;
      const z = AREA.minZ + ((j + 0.5) / n) * AREA.size;
      const out = (1 - shoreAt(x, z)) / 12;
      data[j * n + i] = Math.round(255 * Math.min(1, Math.max(0, out)));
    }
  }
  const texture = new DataTexture(data, n, n, RedFormat, UnsignedByteType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const VERTEX = /* glsl */ `
  uniform mat4 uMirror;
  varying vec4 vMirror;
  varying vec3 vWorld;
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vMirror = uMirror * world;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uReflection;
  uniform sampler2D uNormals;
  uniform sampler2D uDepth;
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uFoam;
  uniform vec3 uSunDir;
  uniform vec3 uSunColour;
  uniform vec4 uWakes[${WAKES}];
  #ifdef FROZEN
    uniform vec3 uHole;
    uniform vec3 uIceLight;
    uniform vec4 uRinks[${GREEN_TUBS.length}];
    uniform vec2 uAhead;
    float iceHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float iceNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(iceHash(i), iceHash(i + vec2(1.0, 0.0)), f.x),
                 mix(iceHash(i + vec2(0.0, 1.0)), iceHash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
  #endif
  varying vec4 vMirror;
  varying vec3 vWorld;
  #include <fog_pars_fragment>
  void main() {
    vec2 p = vWorld.xz;
    vec3 toEye = cameraPosition - vWorld;
    float away = length(toEye);
    vec3 view = toEye / away;
    float d = texture2D(uDepth, (p - vec2(${AREA.minX}.0, ${AREA.minZ}.0)) / ${AREA.size}.0).r * 12.0 - 1.0;

    vec2 a = texture2D(uNormals, p * 0.085 + vec2(uTime * 0.012, uTime * 0.008)).xy * 2.0 - 1.0;
    vec2 b = texture2D(uNormals, p * 0.031 - vec2(uTime * 0.006, uTime * 0.0045)).xy * 2.0 - 1.0;
    vec2 c = texture2D(uNormals, p * 0.27 + vec2(-uTime * 0.03, uTime * 0.022)).xy * 2.0 - 1.0;
    /* Breaths of wind: some of the lake ruffled, some of it glass. */
    float gust = texture2D(uNormals, p * 0.0065 + vec2(uTime * 0.0022, -uTime * 0.0014)).x;
    float ruffle = mix(0.4, 1.1, smoothstep(0.42, 0.62, gust));
    vec2 slope = (a * 0.55 + b * 0.7 + c * 0.32) * ruffle;

    /* Rings spreading from whatever is moving, and a wake drawn out behind it. */
    for (int i = 0; i < ${WAKES}; i++) {
      vec4 w = uWakes[i];
      vec2 off = p - w.xy;
      float r = length(off);
      float reach = w.w;
      if (r < reach) {
        float behind = 0.35 + 0.65 * smoothstep(0.3, -0.9, dot(off / max(r, 0.001), vec2(sin(w.z), cos(w.z))));
        float fade = (1.0 - r / reach);
        slope += (off / max(r, 0.05)) * cos(r * (26.0 / reach) - uTime * 3.2) * fade * fade * behind * 1.5;
      }
    }
    slope *= 0.036;
    vec3 n = normalize(vec3(slope.x, 1.0, slope.y));

    vec2 uv = vMirror.xy / vMirror.w;
    uv += slope * vec2(0.42, 0.9) / (1.0 + away * 0.012);
    vec3 mirror = texture2D(uReflection, clamp(uv, 0.002, 0.998)).rgb;

    float facing = clamp(dot(n, view), 0.0, 1.0);
    float fresnel = mix(0.1, 0.86, pow(max(1.0 - facing, 0.0), 3.4));
    vec3 body = mix(uShallow, uDeep, smoothstep(0.0, 7.0, d));
    vec3 colour = mix(body, mirror, fresnel);

    vec3 half_ = normalize(view + uSunDir);
    float glint = pow(max(dot(normalize(vec3(slope.x * 2.6, 1.0, slope.y * 2.6)), half_), 0.0), 620.0);
    colour += uSunColour * glint * 2.6;

    /* Where it laps the pebbles. */
    float lap = 0.32 + 0.16 * sin(uTime * 0.9 + p.x * 0.7 + p.y * 0.5) + a.x * 0.3;
    float line = smoothstep(lap + 0.32, lap, d) * smoothstep(lap - 0.55, lap, d);
    colour = mix(colour, uFoam, line * 0.42);

    #ifdef FROZEN
    {
      /* One hole, with a ragged lip; the rest is ice. */
      float edge = length(p - uHole.xy) - uHole.z - (iceNoise(p * 2.3) - 0.5) * 0.4;
      float frozen = smoothstep(-0.03, 0.05, edge);
      /* Snow lies over most of it, blown into patches and long low ridges. */
      vec2 wind = vec2(dot(p, vec2(0.82, 0.57)), dot(p, vec2(-0.57, 0.82)));
      vec2 lying = vec2(wind.x * 0.16, wind.y * 0.42);
      float drift = iceNoise(lying) * 0.58 + iceNoise(lying * 2.9 + 4.0) * 0.28 + iceNoise(p * 2.2) * 0.14;
      float snowed = smoothstep(0.36, 0.44, drift + 0.3 * smoothstep(3.2, 0.3, d));
      /* The tubs keep their lanes swept, and the ducks the way round the hole. */
      float swept = smoothstep(1.35, 0.55, edge + (iceNoise(p * 1.7) - 0.5) * 0.7);
      /* Cracks: long wandering lines, whiter where two meet. */
      vec2 bend = p + vec2(iceNoise(p * 0.5), iceNoise(p * 0.5 + 7.0)) * 2.6;
      float c1 = abs(iceNoise(bend * 0.24) - 0.5);
      float c2 = abs(iceNoise(bend * 0.52 + 20.0) - 0.5);
      float cracks = smoothstep(0.014, 0.0, c1) + smoothstep(0.012, 0.0, c2) * 0.6;
      /* What the skates have cut: three laps a tub, no two quite the same. */
      float cut = 0.0;
      float lane = 0.0;
      for (int i = 0; i < ${GREEN_TUBS.length}; i++) {
        vec2 o = p - uRinks[i].xy;
        vec2 q = vec2(dot(o, uAhead), dot(o, vec2(-uAhead.y, uAhead.x))) / uRinks[i].zw;
        float r = length(q);
        float wide = (uRinks[i].z + uRinks[i].w) * 0.5;
        float wobble = (iceNoise(p * 0.9 + float(i) * 5.0) - 0.5) * 0.34;
        lane = max(lane, smoothstep(0.95, 0.6, abs((r - 1.0) * wide) + (iceNoise(p * 1.3 + float(i)) - 0.5) * 0.5));
        for (int k = -1; k <= 1; k++) {
          float off = (r - 1.0) * wide + wobble * float(k + 2) * 0.5;
          cut += smoothstep(0.045, 0.0, abs(off - 0.27)) + smoothstep(0.045, 0.0, abs(off + 0.27));
        }
      }
      swept = max(swept, lane);
      snowed *= 1.0 - swept;
      /* Bare and scoured it is pale grey-blue; only swept lanes are clear enough to be blue; by the hole it is thin, and black. */
      float thin = smoothstep(1.5, 0.1, edge);
      vec3 scoured = mix(vec3(0.44, 0.56, 0.63), vec3(0.62, 0.72, 0.78), iceNoise(p * 0.8 + 9.0));
      vec3 glassy = mix(vec3(0.13, 0.31, 0.38), vec3(0.22, 0.43, 0.50), iceNoise(p * 0.7 + 2.0));
      vec3 bare = mix(scoured, glassy, lane);
      bare = mix(bare, vec3(0.012, 0.055, 0.07), thin);
      bare += vec3(0.14, 0.18, 0.19) * step(0.93, iceNoise(p * 9.0)) * (1.0 - thin * 0.7);
      vec3 ice = mix(bare, vec3(0.86, 0.94, 0.97), clamp(cracks * (0.9 - 0.4 * thin) + min(cut, 1.0) * 0.8, 0.0, 1.0));
      /* The ridges catch the sun on one side and hold blue on the other. */
      vec2 toSun = normalize(uSunDir.xz + 1e-4) * 0.5;
      vec2 leeWind = vec2(dot(p - toSun, vec2(0.82, 0.57)), dot(p - toSun, vec2(-0.57, 0.82)));
      vec2 lee = vec2(leeWind.x * 0.16, leeWind.y * 0.42);
      float relief = clamp((drift - (iceNoise(lee) * 0.58 + iceNoise(lee * 2.9 + 4.0) * 0.28 + iceNoise((p - toSun) * 2.2) * 0.14)) * 3.4, -1.0, 1.0);
      vec3 blown = mix(vec3(0.84, 0.89, 0.94), vec3(0.62, 0.72, 0.84), clamp(relief, 0.0, 1.0)) + max(-relief, 0.0) * 0.08;
      ice = mix(ice, blown, snowed);
      /* Ice keeps the red out of what it gives back, whatever the sun's colour. */
      vec3 cold = mix(uIceLight, vec3(0.86, 1.0, 1.06) * dot(uIceLight, vec3(0.3, 0.59, 0.11)), 0.8);
      vec3 lit = ice * mix(cold, uIceLight, snowed);
      /* Polished between the drifts: the park is still in it, softly. */
      vec2 still = vMirror.xy / vMirror.w + (vec2(iceNoise(p * 5.0), iceNoise(p * 5.0 + 3.0)) - 0.5) * 0.006;
      vec3 sheen = texture2D(uReflection, clamp(still, 0.002, 0.998)).rgb;
      lit = mix(lit, sheen, (1.0 - snowed) * mix(0.03, 0.2, pow(1.0 - clamp(view.y, 0.0, 1.0), 3.0)));
      /* The lip of the hole: broken white, wet underneath. */
      float lip = smoothstep(0.2, 0.09, edge) * frozen;
      lit = mix(lit, vec3(0.90, 0.97, 1.0) * uIceLight, lip);
      vec3 bath = mix(vec3(0.01, 0.075, 0.09) * uIceLight, colour, 0.34);
      colour = mix(bath * mix(1.0, 0.5, smoothstep(-0.3, 0.0, edge)), lit, frozen);
    }
    #endif

    gl_FragColor = vec4(colour, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export interface GreenWaterProps {
  readonly hours: number;
  /** The scene's clock, shared with the tubs and the ducks so their wakes are under them. */
  readonly secondsRef: { readonly current: number };
  /** Frozen over, but for the ducks' hole. */
  readonly winter: boolean;
}

export function GreenWater({ hours, secondsRef, winter }: GreenWaterProps): React.JSX.Element {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);
  const sky = useMemo(() => seaSkyAt(hours), [hours]);

  const made = useMemo(() => {
    const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType });
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      fog: true,
      defines: winter ? { FROZEN: '' } : {},
      uniforms: {
        ...UniformsUtils.clone(UniformsLib.fog),
        uMirror: { value: new Matrix4() },
        uReflection: { value: target.texture },
        uNormals: { value: makeDetailNormals(256) },
        uDepth: { value: depthTexture() },
        uTime: { value: 0 },
        uHole: { value: new Vector3(HOLE.x, HOLE.z, HOLE.radius) },
        uIceLight: { value: new Color() },
        uRinks: {
          value: GREEN_TUBS.map((tub) => {
            const at = greenPoint(tub.at);
            return new Vector4(at.x, at.z, tub.round[0], tub.round[1]);
          }),
        },
        uAhead: {
          value: new Vector2(
            Math.sin(GREEN_PLAN.arrival.facing),
            Math.cos(GREEN_PLAN.arrival.facing),
          ),
        },
        uShallow: { value: new Color() },
        uDeep: { value: new Color() },
        uFoam: { value: new Color() },
        uSunDir: { value: new Vector3(0, 1, 0) },
        uSunColour: { value: new Color() },
        uWakes: { value: Array.from({ length: WAKES }, () => new Vector4()) },
      },
    });
    const geometry = new PlaneGeometry(AREA.size, AREA.size);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(AREA.minX + AREA.size / 2, LEVEL, AREA.minZ + AREA.size / 2);
    const mesh = new Mesh(geometry, material);
    mesh.name = 'green-water';
    const eye = new PerspectiveCamera();
    eye.layers.set(REFLECTED);
    return { target, material, geometry, mesh, eye };
  }, [winter]);

  useEffect(
    () => () => {
      const u = made.material.uniforms;
      (u['uNormals']?.value as DataTexture | undefined)?.dispose();
      (u['uDepth']?.value as DataTexture | undefined)?.dispose();
      made.target.dispose();
      made.material.dispose();
      made.geometry.dispose();
    },
    [made],
  );

  useEffect(() => {
    /* Half the picture is plenty under ripples. */
    const pixel = gl.getPixelRatio();
    const scale = Math.min(0.5, 640 / Math.max(1, size.height * pixel));
    made.target.setSize(
      Math.max(2, Math.round(size.width * pixel * scale)),
      Math.max(2, Math.round(size.height * pixel * scale)),
    );
  }, [gl, made, size.width, size.height]);

  useEffect(() => {
    const u = made.material.uniforms;
    const day = 1 - sky.night;
    const lit = 0.16 + day * 0.84;
    (u['uShallow']?.value as Color).set(GREEN_COLOURS.shallow).multiplyScalar(lit);
    (u['uDeep']?.value as Color).set(GREEN_COLOURS.deep).multiplyScalar(lit);
    (u['uFoam']?.value as Color).copy(sky.horizon).multiplyScalar(0.9);
    /* Ice and lying snow take the hour's own sun and sky, as the banks beside them do. */
    (u['uIceLight']?.value as Color)
      .copy(sky.keyColour)
      .multiplyScalar(sky.keyIntensity * Math.max(0.12, sky.keyDirection.y) * 0.42)
      .add(ICE_SKY.copy(sky.horizon).multiplyScalar(sky.daylight * 0.42));
    (u['uSunDir']?.value as Vector3).copy(sky.keyDirection);
    (u['uSunColour']?.value as Color).copy(sky.keyColour).multiplyScalar(sky.keyIntensity);
  }, [made, sky]);

  const work = useMemo(
    () => ({
      normal: new Vector3(0, 1, 0),
      at: new Vector3(0, LEVEL, 0),
      from: new Vector3(),
      view: new Vector3(),
      look: new Vector3(),
      turn: new Matrix4(),
      plane: new Plane(),
      clip: new Vector4(),
      q: new Vector4(),
      buffer: new Vector2(),
      frame: 0,
    }),
    [],
  );

  useFrame(({ camera }) => {
    /* While the door is shut nothing is drawn, and a mirror of nothing is work for nobody. */
    if (drawingHeld() || !(camera instanceof PerspectiveCamera)) return;
    const u = made.material.uniforms;
    const seconds = secondsRef.current;
    if (u['uTime'] !== undefined) u['uTime'].value = seconds;
    const wakes = u['uWakes']?.value as Vector4[];
    if (winter) {
      /* Only whoever is in the bath makes a ripple. */
      const bather = queueAt(seconds).find((duck) => duck.doing === 'bathing');
      if (bather === undefined) wakes[0]?.set(0, 0, 0, 0);
      else wakes[0]?.set(bather.x, bather.z, bather.facing, 1.5);
    } else {
      GREEN_TUBS.forEach((_, i) => {
        const tub = tubAt(i, seconds);
        wakes[i]?.set(tub.x, tub.z, tub.facing, 3.6);
      });
      ducksAt(seconds).forEach((duck, i) => {
        wakes[GREEN_TUBS.length + i]?.set(duck.x, duck.z, duck.facing, duck.lead ? 1.5 : 1);
      });
    }

    /* Lights must be on the layer too, and some of the park arrives after its textures do. */
    if (work.frame % 60 === 0) {
      scene.traverse((o) => {
        if ('isLight' in o) o.layers.enable(REFLECTED);
        else if (o.name === MIRRORED) reflect(o);
      });
    }
    work.frame += 1;

    camera.updateMatrixWorld();
    const { eye, target } = made;
    work.from.setFromMatrixPosition(camera.matrixWorld);
    work.view.subVectors(work.at, work.from).reflect(work.normal).negate().add(work.at);
    work.turn.extractRotation(camera.matrixWorld);
    work.look.set(0, 0, -1).applyMatrix4(work.turn).add(work.from);
    work.look.subVectors(work.at, work.look).reflect(work.normal).negate().add(work.at);
    eye.position.copy(work.view);
    eye.up.set(0, 1, 0).applyMatrix4(work.turn).reflect(work.normal);
    eye.lookAt(work.look);
    eye.far = camera.far;
    eye.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    (u['uMirror']?.value as Matrix4)
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(eye.projectionMatrix)
      .multiply(eye.matrixWorldInverse);
    /* Nothing under the water may show in it: the near plane is laid along the surface. */
    work.plane
      .setFromNormalAndCoplanarPoint(work.normal, work.at)
      .applyMatrix4(eye.matrixWorldInverse);
    work.clip.set(
      work.plane.normal.x,
      work.plane.normal.y,
      work.plane.normal.z,
      work.plane.constant,
    );
    const m = eye.projectionMatrix.elements;
    work.q.set(
      (Math.sign(work.clip.x) + m[8]) / m[0],
      (Math.sign(work.clip.y) + m[9]) / m[5],
      -1,
      (1 + m[10]) / m[14],
    );
    work.clip.multiplyScalar(2 / work.clip.dot(work.q));
    m[2] = work.clip.x;
    m[6] = work.clip.y;
    m[10] = work.clip.z + 1;
    m[14] = work.clip.w;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();

    const shadows = gl.shadowMap.autoUpdate;
    const before = gl.getRenderTarget();
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(target);
    gl.clear();
    gl.render(scene, eye);
    gl.setRenderTarget(before);
    gl.shadowMap.autoUpdate = shadows;
  });

  return <primitive object={made.mesh} />;
}
