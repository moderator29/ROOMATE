/**
 * Wet ground: a standard material that darkens and goes glossy as the
 * weather soaks it, and gathers puddles that hold the sky's reflection
 * (`three-custom-shader-material` on the material a scene already uses).
 *
 * The reflection is the scene's environment, the HDRI through PMREM, on
 * every device; there is no screen-space pass (see DECISIONS, 15 December:
 * realism-effects does not run on three 0.187). Puddles sit in world
 * space, so a road made of many tiles puddles as one surface.
 */

import { MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';
import { WET_SURFACE } from '@roomate/content';

const VERTEX = /* glsl */ `
varying vec3 vWetWorld;
void main() {
  vec4 at = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    at = instanceMatrix * at;
  #endif
  vWetWorld = (modelMatrix * at).xyz;
}
`;

const FRAGMENT = /* glsl */ `
uniform float uWetness;
uniform float uDarken;
uniform float uPuddleRoughness;
uniform float uDampGloss;
uniform float uPuddleScale;
uniform float uPuddleEdge;
varying vec3 vWetWorld;

float wetHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float wetNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(wetHash(i), wetHash(i + vec2(1.0, 0.0)), u.x),
    mix(wetHash(i + vec2(0.0, 1.0)), wetHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 at = vWetWorld.xz * uPuddleScale;
  float field = wetNoise(at) * 0.65 + wetNoise(at * 3.1 + 7.3) * 0.35;
  float level = 1.0 - uWetness;
  float puddle = smoothstep(level, level + uPuddleEdge, field) * step(0.001, uWetness);
  float soak = max(uWetness * uDampGloss, puddle);
  csm_DiffuseColor.rgb *= mix(1.0, uDarken, max(uWetness, puddle));
  csm_Roughness = mix(csm_Roughness, uPuddleRoughness, soak);
}
`;

/** A wet material and the one dial it is driven by. */
export interface WetSurface {
  readonly material: MeshStandardMaterial;
  /** 0 is dry, 1 is after a downpour; usually eased toward the weather's. */
  setWetness(wetness: number): void;
}

/**
 * Makes a wet surface, or soaks a standard material a scene already has
 * (its PBR maps included). The library patches the material it is handed
 * in place, so what comes back is still a plain `MeshStandardMaterial`
 * that `wearPbr` and everything else accepts.
 */
export function makeWetSurface(
  base: MeshStandardMaterial | MeshStandardMaterialParameters = {},
): WetSurface {
  const uniforms = {
    uWetness: { value: 0 },
    uDarken: { value: WET_SURFACE.darken },
    uPuddleRoughness: { value: WET_SURFACE.puddleRoughness },
    uDampGloss: { value: WET_SURFACE.dampGloss },
    uPuddleScale: { value: WET_SURFACE.puddleScale },
    uPuddleEdge: { value: WET_SURFACE.puddleEdge },
  };
  const material = base instanceof MeshStandardMaterial ? base : new MeshStandardMaterial(base);
  new CustomShaderMaterial({
    baseMaterial: material,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
  });
  return {
    material,
    setWetness(wetness) {
      uniforms.uWetness.value = Math.min(1, Math.max(0, wetness));
    },
  };
}
