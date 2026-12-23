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

const guard = (colour: string): string => /* glsl */ `
{
  uvec4 roomateBits = floatBitsToUint( ${colour} ) & 0x7f800000u;
  if ( any( equal( roomateBits, uvec4( 0x7f800000u ) ) ) ) ${colour} = vec4( 0.0 );
  ${colour}.rgb = min( ${colour}.rgb, vec3( 1000.0 ) );
}
`;

/** Puts the guard on every material built from here on. Safe to call more than once. */
export function keepPixelsGood(): void {
  if (ShaderChunk.tonemapping_fragment.includes('roomateBits')) return;
  ShaderChunk.tonemapping_fragment = guard('gl_FragColor') + ShaderChunk.tonemapping_fragment;
}

keepPixelsGood();

/** Where the glow reads the picture, in the library's own words. */
const READS = 'vec4 texel=texture2D(inputBuffer,vUv);';

/**
 * And none is spread. Some shaders of our own (steam, snow, fire, the sky)
 * never pass three's chunk, so the glow asks once more as it reads the
 * picture, before the first blur: a bad pixel from anywhere stays one pixel.
 */
export function readGoodPixels(material: { fragmentShader: string }): void {
  if (!material.fragmentShader.includes(READS))
    throw new Error('The glow reads its picture another way now: guard it there (goodPixels.ts).');
  material.fragmentShader = material.fragmentShader.replace(READS, READS + guard('texel'));
}
