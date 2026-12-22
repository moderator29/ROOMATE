/**
 * The material every plant is drawn with, and the wind that moves it.
 *
 * A Lambert material, like the rest of the district, with the foliage atlas
 * as its map and alpha-tested leaves. Its vertex shader is given a sway: the
 * whole plant leans downwind and rocks (each vertex by its height share and
 * its species' numbers, carried in the `aWind` attribute), and each leaf card
 * shivers on its own. The displacement is added after the instance or batch
 * matrix, so the wind blows the same way over every plant however it is
 * turned, and a plant's phase comes from where it stands, so a street of
 * trees does not rock in step.
 *
 * The wind's strength and bearing are one shared set of uniforms: setting
 * them once (from the weather, `Planting.tsx`) moves every plant in view.
 */

import {
  DoubleSide,
  MeshLambertMaterial,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from 'three';

export const PLANT_WIND = {
  uTime: { value: 0 },
  /** 0 to 1: still to a gale. */
  uWind: { value: 0.3 },
  /** Unit vector in the ground plane, the way the wind blows. */
  uDir: { value: [0.8, 0.6] as [number, number] },
};

const DECLARE = /* glsl */ `
attribute vec3 aWind;
uniform float uTime;
uniform float uWind;
uniform vec2 uDir;
`;

/*
 * `aWind`: x is how far this vertex leans in a full gale (metres), y how far
 * it shivers, z how quickly its plant rocks. Batched or instanced, the plant's
 * own position is the translation of its matrix.
 */
const PROJECT = /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
vec3 plantBase = vec3( 0.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
	plantBase = batchingMatrix[ 3 ].xyz;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
	plantBase = instanceMatrix[ 3 ].xyz;
#endif
float plantPhase = plantBase.x * 0.37 + plantBase.z * 0.23;
float gust = 0.7 + 0.3 * sin( uTime * 0.29 + plantPhase * 0.4 ) * sin( uTime * 0.13 + plantPhase );
float rock = 0.62 + 0.38 * sin( uTime * aWind.z * 6.2832 + plantPhase );
float lean = uWind * gust * aWind.x * rock;
mvPosition.xz += uDir * lean;
mvPosition.xz += vec2( -uDir.y, uDir.x ) * lean * 0.22 * sin( uTime * aWind.z * 3.7 + plantPhase * 1.7 );
mvPosition.y -= lean * lean * 0.08;
float shiver = uWind * ( 0.35 + 0.65 * gust ) * aWind.y * sin( uTime * 5.3 + plantPhase * 3.1 + position.y * 2.7 + position.x * 1.9 );
mvPosition.xyz += vec3( shiver, shiver * 0.5, -shiver * 0.8 );
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;

/** Give a material's vertex shader the sway. */
export function addWind(shader: WebGLProgramParametersWithUniforms): void {
  shader.uniforms['uTime'] = PLANT_WIND.uTime;
  shader.uniforms['uWind'] = PLANT_WIND.uWind;
  shader.uniforms['uDir'] = PLANT_WIND.uDir;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${DECLARE}`)
    .replace('#include <project_vertex>', PROJECT);
}

/**
 * Lights both sides of a leaf or a card alike.
 *
 * A plant's normals say how its crown is lit, not which way a card faces.
 * three.js turns the normal round on the back of a two-sided surface, so a
 * card lit from above was lit from below when seen from behind: black, beside
 * its neighbour in full sun. The normal is put back as it was built.
 */
export function lightBothSides(shader: { fragmentShader: string }): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal = normalize( vNormal );',
  );
}

/** A Lambert material that sways in `PLANT_WIND`. */
export function plantMaterial(
  map: Texture,
  options: { readonly vertexColors?: boolean } = {},
): MeshLambertMaterial {
  const material = new MeshLambertMaterial({
    map,
    vertexColors: options.vertexColors ?? true,
    alphaTest: 0.42,
    /* Alpha-to-coverage softens the cut leaf edges. It needs samples: the
       post stack multisamples its scene target (TierSettings.postSamples),
       which is what cured the white leaf specks. */
    alphaToCoverage: true,
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    addWind(shader);
    lightBothSides(shader);
  };
  material.customProgramCacheKey = () => 'roomate-plant-wind';
  return material;
}
