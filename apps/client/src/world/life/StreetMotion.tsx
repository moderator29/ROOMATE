/**
 * The street's own small motions (`STREET_MOTION`): cloth banners on the
 * lamp columns rippling in the city's wind, and steam rising off the
 * market stalls when it is cold. Two instanced draw calls for a whole
 * district, all motion in the vertex shader: the CPU writes the
 * instances once.
 *
 * The banners read the plants' wind (`PLANT_WIND`), so a banner and the
 * tree beside it move to the same weather. A banner's free edge swings and
 * its cloth ripples out from the column; the hem at the column stays put.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  UniformsLib,
  ShaderMaterial,
  Vector3,
} from 'three';
import { STREET_MOTION } from '@roomate/content';
import type { DistrictLayout, KitInstance } from '@roomate/world';
import { perfStats } from '../../perf/stats.ts';
import { InViewInstances } from '../../render/inViewInstances.ts';
import { PLANT_WIND } from '../landscape/windMaterial.ts';
import { wearsBanners } from '../city/bannerPlan.ts';
import { stableRoll } from './stableRoll.ts';
import type { StreetlightSpot } from '../road/streetlights.ts';

const B = STREET_MOTION.banner;
const S = STREET_MOTION.steam;

/**
 * The banner is lit cloth (a standard material, so it darkens at night and
 * takes the lamps), with the ripple and the pale band patched in.
 */
function bannerMaterial(time: { value: number }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.92, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uWind = PLANT_WIND.uWind;
    shader.uniforms.uBand = { value: new Color(B.band) };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform float uWind;
attribute float instancePhase;
varying vec2 vBannerUv;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vBannerUv = uv;
/* uv.x is 0 at the column and 1 at the free edge. */
float bannerWave = sin(uTime * ${(B.waveHz * Math.PI * 2).toFixed(3)} * (0.6 + uWind * 0.6) - uv.x * ${(B.waveK * B.width).toFixed(3)} + instancePhase);
float bannerGust = 0.5 + 0.5 * sin(uTime * 0.37 + instancePhase * 1.7);
transformed.z += bannerWave * ${B.swingM.toFixed(3)} * (0.25 + uWind) * (0.6 + 0.4 * bannerGust) * uv.x * (0.6 + 0.4 * (1.0 - uv.y));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uBand;
varying vec2 vBannerUv;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
/* A pale band across the lower third: cloth in the street's colours, no words. */
diffuseColor.rgb = mix(diffuseColor.rgb, uBand, step(0.18, vBannerUv.y) * step(vBannerUv.y, 0.27));`,
      );
  };
  material.customProgramCacheKey = () => 'roomate-banner';
  return material;
}

/** A rising, growing, fading puff of steam or smoke. */
export interface PuffSpec {
  readonly lifeS: number;
  readonly riseMps: number;
  readonly startM: number;
  readonly endM: number;
  readonly opacity: number;
  readonly colour: string;
  /** Metres a second it drifts the way the wind blows, at full wind. */
  readonly driftMps: number;
}

const f = (n: number): string => n.toFixed(3);

/**
 * Soft billboards that rise from each instance's spot, out of step by their
 * phase, all motion in the vertex shader. Fogged like the street, so a far
 * chimney's smoke greys into the haze with its roof.
 */
export function puffMaterial(time: { value: number }, spec: PuffSpec): ShaderMaterial {
  const colour = new Color(spec.colour);
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: {
      ...UniformsLib.fog,
      uTime: time,
      uWind: PLANT_WIND.uWind,
      uDir: PLANT_WIND.uDir,
      uColour: { value: colour },
    },
    vertexShader: /* glsl */ `
uniform float uTime;
uniform float uWind;
uniform vec2 uDir;
attribute float instancePhase;
varying vec2 vUv;
varying float vLife;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  float life = fract(uTime / ${f(spec.lifeS)} + instancePhase);
  vLife = life;
  float age = life * ${f(spec.lifeS)};
  vec3 base = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  base.y += age * ${f(spec.riseMps)};
  base.xz += uDir * age * ${f(spec.driftMps)} * uWind;
  base.x += sin(life * 5.0 + instancePhase * 9.0) * 0.12 * life;
  float size = mix(${f(spec.startM)}, ${f(spec.endM)}, life);
  /* A billboard: the quad turned to face the lens. */
  vec4 mvPosition = viewMatrix * vec4(base, 1.0);
  mvPosition.xy += position.xy * size;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`,
    fragmentShader: /* glsl */ `
uniform vec3 uColour;
varying vec2 vUv;
varying float vLife;
#include <fog_pars_fragment>
void main() {
  vec2 c = vUv - 0.5;
  float puff = exp(-dot(c, c) * 9.0);
  float fade = smoothstep(0.0, 0.15, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
  gl_FragColor = vec4(uColour, puff * fade * ${f(spec.opacity)});
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`,
  });
}

const STEAM: PuffSpec = {
  lifeS: S.lifeS,
  riseMps: S.riseMps,
  startM: S.startM,
  endM: S.endM,
  opacity: S.opacity,
  colour: '#eef0f4',
  driftMps: 0.15,
};

export interface Placed {
  readonly matrices: readonly Matrix4[];
  readonly phases: Float32Array;
  readonly tints?: Float32Array;
}

/**
 * A banner on every `everyLamp`th streetlight that has no printed pair on it
 * already (`wearsBanners`), hung beside the column under its arm.
 */
export function bannersFor(lamps: readonly StreetlightSpot[]): Placed {
  const chosen = lamps.filter(({ id }, i) => i % B.everyLamp === 0 && !wearsBanners(id));
  const matrices: Matrix4[] = [];
  const phases = new Float32Array(chosen.length);
  const tints = new Float32Array(chosen.length * 3);
  const up = new Vector3(0, 1, 0);
  const one = new Vector3(1, 1, 1);
  const tint = new Color();
  chosen.forEach((lamp, i) => {
    /* The cloth runs out from the column along the arm: local +x is `toRoad`. */
    const turn = new Quaternion().setFromAxisAngle(up, Math.atan2(-lamp.toRoad.z, lamp.toRoad.x));
    const offset = B.gapM + B.width / 2;
    const at = new Vector3(
      lamp.foot.x + lamp.toRoad.x * offset,
      lamp.height - B.belowTopM - B.height / 2,
      lamp.foot.z + lamp.toRoad.z * offset,
    );
    matrices.push(new Matrix4().compose(at, turn, one));
    phases[i] = stableRoll(lamp.id) * Math.PI * 2;
    const pick = Math.floor(stableRoll(`${lamp.id}:cloth`) * B.colours.length) % B.colours.length;
    tint.set(B.colours[pick] ?? B.colours[0]);
    tints.set([tint.r, tint.g, tint.b], i * 3);
  });
  return { matrices, phases, tints };
}

/** Where a stall's steam leaves it: the top of its counter, district metres. */
export interface SteamVent {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The stalls of a layout and of the street's own kit, as vents. */
export function stallVents(
  layout: DistrictLayout,
  extra: readonly KitInstance[] = [],
): readonly SteamVent[] {
  return [
    ...layout.dressing
      .filter((item) => item.kind === 'stall')
      .map((item) => ({ x: item.x, y: S.fromM, z: item.z })),
    ...extra
      .filter((part) => part.part === 'stall')
      .map((part) => ({ x: part.x, y: part.y + part.sy / 2, z: part.z })),
  ];
}

/** Steam over the stalls that are cooking: `puffs` billboards each, out of step. */
export function steamFor(vents: readonly SteamVent[]): Placed {
  const cooking = vents.filter(
    (vent) => stableRoll(`${vent.x.toFixed(2)},${vent.z.toFixed(2)}:steam`) < S.stallShare,
  );
  const matrices: Matrix4[] = [];
  const phases = new Float32Array(cooking.length * S.puffs);
  cooking.forEach((vent, i) => {
    const offset = stableRoll(`${vent.x.toFixed(2)},${vent.z.toFixed(2)}`) * 0.13;
    for (let k = 0; k < S.puffs; k += 1) {
      matrices.push(new Matrix4().makeTranslation(vent.x, vent.y, vent.z));
      phases[i * S.puffs + k] = k / S.puffs + offset;
    }
  });
  return { matrices, phases };
}

export function instanced(
  geometry: PlaneGeometry,
  material: ShaderMaterial | MeshStandardMaterial,
  placed: Placed,
): InstancedMesh | null {
  if (placed.matrices.length === 0) return null;
  geometry.setAttribute('instancePhase', new InstancedBufferAttribute(placed.phases, 1));
  const mesh = new InstancedMesh(geometry, material, placed.matrices.length);
  placed.matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  if (placed.tints !== undefined) {
    mesh.instanceColor = new InstancedBufferAttribute(placed.tints, 3);
  }
  mesh.frustumCulled = false;
  return mesh;
}

export function StreetMotion({
  vents,
  lamps,
  cold,
}: {
  readonly vents: readonly SteamVent[];
  readonly lamps: readonly StreetlightSpot[];
  /** Steam shows in the cold: winter, or a wet day. */
  readonly cold: boolean;
}): React.JSX.Element {
  const time = useMemo(() => ({ value: 0 }), []);
  const banners = useMemo(() => {
    const geometry = new PlaneGeometry(B.width, B.height, 4, 5);
    /* uv.x runs from the column out: the plane's left edge is the hem. */
    const mesh = instanced(geometry, bannerMaterial(time), bannersFor(lamps));
    /* Cloth that moves in the wind does not hold a cap of snow. */
    if (mesh !== null) mesh.userData.roomateNoSnow = true;
    return mesh;
  }, [lamps, time]);
  const steam = useMemo(() => {
    const geometry = new PlaneGeometry(1, 1);
    return instanced(geometry, puffMaterial(time, STEAM), steamFor(vents));
  }, [vents, time]);

  useEffect(
    () => () => {
      for (const mesh of [banners, steam]) {
        if (mesh === null) continue;
        mesh.geometry.dispose();
        if (!Array.isArray(mesh.material)) mesh.material.dispose();
      }
    },
    [banners, steam],
  );

  useEffect(() => {
    perfStats.streetBanners = banners?.count ?? 0;
    return () => {
      perfStats.streetBanners = 0;
    };
  }, [banners]);

  /* A street's flags hang on both sides of the camera: only those in the frame are drawn. */
  const flying = useMemo(() => (banners === null ? null : new InViewInstances(banners)), [banners]);
  useEffect(() => () => flying?.dispose(), [flying]);

  useFrame(({ camera }, delta) => {
    time.value += Math.min(delta, 0.1);
    flying?.look(camera);
  });

  return (
    <group>
      {flying === null ? null : <primitive object={flying.mesh} />}
      {cold && steam !== null ? <primitive object={steam} renderOrder={8} /> : null}
    </group>
  );
}
