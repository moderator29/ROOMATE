/**
 * Height fog: haze that lies on the ground and thins going up.
 *
 * `docs/QUALITY-BAR.md` asks for depth from fog and haze, and the reference
 * frames show it the way real air does: the far end of a street goes pale,
 * the tops of towers stand clear of it. Three's own exponential fog is
 * uniform in every direction, so a tower and the road under it fade alike.
 *
 * This swaps the exponential branch of three's fog chunks for the analytic
 * integral of a density that falls off exponentially with height, along
 * the ray from the camera to the pixel. Only a scene whose fog is a
 * `FogExp2` is touched: the flat's linear fog keeps its own chunks.
 */

import { ShaderChunk } from 'three';
import { HEIGHT_FOG } from '@roomate/content';

const VERTEX_PARS = `
#ifdef USE_FOG
  varying float vFogDepth;
  #ifdef FOG_EXP2
    varying vec3 vFogWorld;
  #endif
#endif
`;

const VERTEX = `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  #ifdef FOG_EXP2
    vFogWorld = ( inverse( viewMatrix ) * mvPosition ).xyz;
  #endif
#endif
`;

const FRAGMENT_PARS = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  #ifdef FOG_EXP2
    uniform float fogDensity;
    varying vec3 vFogWorld;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif
`;

/** The fog's falloff and ceiling are fixed per build, so they are constants. */
function fragment(): string {
  const falloff = HEIGHT_FOG.falloff.toFixed(5);
  const most = HEIGHT_FOG.maxAmount.toFixed(3);
  return `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    vec3 fogRay = vFogWorld - cameraPosition;
    float fogDistance = length( fogRay );
    float fogRise = falloffRise( fogRay.y, ${falloff} );
    float fogAtEye = fogDensity * exp( - ${falloff} * max( cameraPosition.y, 0.0 ) );
    float fogFactor = min( ${most}, 1.0 - exp( - fogAtEye * fogDistance * fogRise ) );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
`;
}

/**
 * The average of the density along a ray that climbs `rise` metres, as a
 * fraction of the density where it starts. Level rays get the whole of it.
 */
const HELPER = `
#if defined( USE_FOG ) && defined( FOG_EXP2 )
  float falloffRise( float rise, float falloff ) {
    float t = falloff * rise;
    return abs( t ) < 0.001 ? 1.0 : ( 1.0 - exp( - t ) ) / t;
  }
#endif
`;

let installed = false;

/** Installs the height fog chunks. Safe to call more than once. */
export function installHeightFog(): void {
  if (installed) return;
  installed = true;
  ShaderChunk.fog_pars_vertex = VERTEX_PARS;
  ShaderChunk.fog_vertex = VERTEX;
  ShaderChunk.fog_pars_fragment = FRAGMENT_PARS + HELPER;
  ShaderChunk.fog_fragment = fragment();
}
