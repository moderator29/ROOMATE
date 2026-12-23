/**
 * The snow's skin up close (`KERB_SNOW.grain`): a fine noise bump on the
 * shading normal so a bank reads as packed crystals rather than plaster,
 * and a sparkle where the odd crystal faces the light. Patched into a
 * standard material's shaders; the noise is in world space, so a bank
 * built from many pieces shares one grain.
 */

import type { WebGLProgramParametersWithUniforms } from 'three';
import { KERB_SNOW } from '@roomate/content';

const NOISE = /* glsl */ `
varying vec3 vSnowWorld;
float snowHash( vec3 p ) {
  p = fract( p * 0.3183099 + 0.1 );
  p *= 17.0;
  return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) );
}
float snowValue( vec3 x ) {
  vec3 i = floor( x );
  vec3 f = fract( x );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix(
    mix( mix( snowHash( i ), snowHash( i + vec3( 1, 0, 0 ) ), f.x ),
         mix( snowHash( i + vec3( 0, 1, 0 ) ), snowHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( snowHash( i + vec3( 0, 0, 1 ) ), snowHash( i + vec3( 1, 0, 1 ) ), f.x ),
         mix( snowHash( i + vec3( 0, 1, 1 ) ), snowHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ),
    f.z );
}
`;

function num(value: number): string {
  return value.toFixed(4);
}

export function addSnowGrain(shader: WebGLProgramParametersWithUniforms): void {
  const g = KERB_SNOW.grain;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSnowWorld;')
    .replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvSnowWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${NOISE}`)
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
{
  vec3 q = vSnowWorld / ${num(g.scale)};
  float e = 0.35;
  float n0 = snowValue( q ) + 0.5 * snowValue( q * 2.7 );
  vec3 grad = vec3(
    snowValue( q + vec3( e, 0.0, 0.0 ) ) + 0.5 * snowValue( ( q + vec3( e, 0.0, 0.0 ) ) * 2.7 ) - n0,
    snowValue( q + vec3( 0.0, e, 0.0 ) ) + 0.5 * snowValue( ( q + vec3( 0.0, e, 0.0 ) ) * 2.7 ) - n0,
    snowValue( q + vec3( 0.0, 0.0, e ) ) + 0.5 * snowValue( ( q + vec3( 0.0, 0.0, e ) ) * 2.7 ) - n0 ) / e;
  vec3 gradView = ( viewMatrix * vec4( grad, 0.0 ) ).xyz;
  normal = normalize( normal - ( gradView - dot( gradView, normal ) * normal ) * ${num(g.bump)} );
}`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
{
  vec3 cell = vSnowWorld / ${num(g.everyM)};
  float crystal = snowHash( floor( cell ) );
  float speck = 1.0 - smoothstep( ${num((g.radiusM / g.everyM) * 0.5)}, ${num(g.radiusM / g.everyM)}, length( fract( cell ) - 0.5 ) );
  speck *= smoothstep( ${num(g.clearM)}, ${num(g.fullM)}, length( vViewPosition ) );
  float facing = max( 0.0, dot( normal, normalize( vViewPosition ) ) );
  totalEmissiveRadiance += vec3( step( 1.0 - ${num(g.sparkle)}, crystal ) * speck * ${num(g.glint)} * facing * facing );
}`,
    );
}
