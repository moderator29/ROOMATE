/**
 * No bad pixel leaves a surface.
 *
 * A formula that divides by nothing, or takes a root of a hair under zero,
 * gives a pixel that is not a number. Alone it is a speck nobody sees. The
 * glow (`PostStack.tsx`) blurs the picture through ever smaller copies, and
 * one such pixel spoils every pixel it is averaged with: a solid black
 * square, half the phone wide, that follows the thing it came from.
 * Which formulas do it depends on the graphics chip, so the last word is
 * had here, on every surface three.js draws: what is not a number is clear
 * black, and nothing is so bright that a few layers of it, laid over each
 * other, run past what the picture's own memory can hold (65,504).
 *
 * Read by its bits: a compiler may assume that numbers are numbers, and
 * drop a plain question.
 */

import { ShaderChunk } from 'three';

const GUARD = /* glsl */ `
{
  uvec4 roomateBits = floatBitsToUint( gl_FragColor ) & 0x7f800000u;
  if ( any( equal( roomateBits, uvec4( 0x7f800000u ) ) ) ) gl_FragColor = vec4( 0.0 );
  gl_FragColor.rgb = min( gl_FragColor.rgb, vec3( 1000.0 ) );
}
`;

/** Puts the guard on every material built from here on. Safe to call more than once. */
export function keepPixelsGood(): void {
  if (ShaderChunk.tonemapping_fragment.includes('roomateBits')) return;
  ShaderChunk.tonemapping_fragment = GUARD + ShaderChunk.tonemapping_fragment;
}

keepPixelsGood();
