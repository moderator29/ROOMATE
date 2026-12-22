/**
 * Lying snow on everything that faces up: roofs, ledges, sills, kerbs,
 * bus shelters and the tops of parked cars
 * (`docs/research/2026-12-15-city-quality.md` rules 6 and 8).
 *
 * A mask, not geometry. Each opaque lit material gets one more patch,
 * chained after whatever patch it already carries: a world normal and a
 * world position from the vertex shader, and in the fragment a cover made
 * of how far the surface faces up, a world-space noise (so drifts stay put
 * as the camera moves) and one shared amount. Under the cover the surface
 * goes blue-white, rough and dull. The ground has its own winter
 * (`STREET_SNOW` in `detailMap.ts`). Nobody who lives in the street is
 * covered: a skinned body is passed over here, and one drawn any other way
 * says so itself, with `userData.roomateNoSnow` (`streetBodies.test.ts`).
 */

import {
  Color,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  type Material,
  type Object3D,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { WINTER } from '@roomate/content';

/** How much lying snow, 0 to 1. Shared by every covered material. */
export const SNOW_COVER = { value: 0 };

/** The camera's world matrix, so a view-space normal can be turned back to the world's. */
export const SNOW_VIEW_INVERSE = { value: new Matrix4() };

const COLOUR = new Color(WINTER.coverColour);
const GLOW = new Color(WINTER.capGlow);

const VERTEX_HEAD = `
uniform mat4 roomateViewInverse;
varying vec3 vRoomateSnowNormal;
varying vec3 vRoomateSnowWorld;
`;

const VERTEX_BODY = `
#include <project_vertex>
vRoomateSnowWorld = ( roomateViewInverse * mvPosition ).xyz;
vRoomateSnowNormal = normalize( ( roomateViewInverse * vec4( transformedNormal, 0.0 ) ).xyz );
`;

const FRAGMENT_HEAD = `
uniform float roomateCover;
varying vec3 vRoomateSnowNormal;
varying vec3 vRoomateSnowWorld;
float roomateCoverHash( vec2 p ) {
  return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 17431.77 );
}
float roomateCoverNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( roomateCoverHash( i ), roomateCoverHash( i + vec2( 1.0, 0.0 ) ), u.x ),
              mix( roomateCoverHash( i + vec2( 0.0, 1.0 ) ), roomateCoverHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
float roomateCoverMask() {
  float up = smoothstep( ${WINTER.coverFacing.toFixed(3)}, ${(WINTER.coverFacing + 0.25).toFixed(3)}, vRoomateSnowNormal.y );
  vec2 p = vRoomateSnowWorld.xz * ${WINTER.coverNoise.toFixed(3)} + vRoomateSnowWorld.y * 0.37;
  float n = roomateCoverNoise( p ) * 0.6 + roomateCoverNoise( p * 3.1 ) * 0.4;
  float drift = smoothstep( 0.05, 0.25, n + roomateCover * 0.35 - 0.12 );
  float above = step( ${WINTER.groundBelowM.toFixed(3)}, vRoomateSnowWorld.y );
  return up * drift * above * roomateCover;
}
`;

const COLOUR_BODY = `
#include <color_fragment>
float roomateSnow = roomateCoverMask();
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( ${COLOUR.r.toFixed(3)}, ${COLOUR.g.toFixed(3)}, ${COLOUR.b.toFixed(3)} ), roomateSnow );
`;

/*
 * Snow throws light back even in shade: a little of it as its own light,
 * so caps on roofs, sills and car roofs read at dusk the way they do in
 * the founder's snow references (16 December), not as grey patches.
 */
const GLOW_BODY = `
#include <emissivemap_fragment>
totalEmissiveRadiance += vec3( ${GLOW.r.toFixed(3)}, ${GLOW.g.toFixed(3)}, ${GLOW.b.toFixed(3)} ) * roomateSnow;
`;

const SURFACE_BODY = `
#include <metalnessmap_fragment>
roughnessFactor = mix( roughnessFactor, 0.78, roomateSnow );
metalnessFactor = mix( metalnessFactor, 0.0, roomateSnow );
`;

/** Whether this material takes the cover at all. */
function coverable(material: Material): boolean {
  if (material.userData.roomateSnow === true) return false;
  if (material.userData.roomateGround !== undefined) return false;
  if (material.transparent) return false;
  return (
    material instanceof MeshStandardMaterial ||
    material instanceof MeshPhysicalMaterial ||
    material instanceof MeshLambertMaterial
  );
}

function patch(material: Material): void {
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (
    shader: WebGLProgramParametersWithUniforms,
    renderer: WebGLRenderer,
  ) => {
    before(shader, renderer);
    shader.uniforms.roomateCover = SNOW_COVER;
    shader.uniforms.roomateViewInverse = SNOW_VIEW_INVERSE;
    shader.vertexShader = `${VERTEX_HEAD}${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      VERTEX_BODY,
    );
    let fragment = `${FRAGMENT_HEAD}${shader.fragmentShader}`.replace(
      '#include <color_fragment>',
      COLOUR_BODY,
    );
    if (fragment.includes('#include <emissivemap_fragment>')) {
      fragment = fragment.replace('#include <emissivemap_fragment>', GLOW_BODY);
    }
    if (fragment.includes('#include <metalnessmap_fragment>')) {
      fragment = fragment.replace('#include <metalnessmap_fragment>', SURFACE_BODY);
    }
    shader.fragmentShader = fragment;
  };
  material.customProgramCacheKey = () => `${key()}-roomate-snow`;
  material.userData.roomateSnow = true;
  material.needsUpdate = true;
}

/**
 * Puts the cover on every material under `root` that should take it and
 * has not yet. Cheap to call again: a patched material is skipped. Returns
 * how many were patched, for the debug read-out.
 */
export function coverScene(root: Object3D): number {
  let patched = 0;
  root.traverse((object) => {
    if (object instanceof SkinnedMesh || !(object instanceof Mesh)) return;
    if (object.userData.roomateNoSnow === true) return;
    const list: readonly Material[] = Array.isArray(object.material)
      ? (object.material as readonly Material[])
      : [object.material as Material];
    for (const material of list) {
      if (!coverable(material)) continue;
      patch(material);
      patched += 1;
    }
  });
  return patched;
}
