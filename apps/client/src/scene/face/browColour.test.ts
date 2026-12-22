/**
 * A raccoon's brows are his own colour, whatever fur is under them.
 *
 * The Boss is deep brown all over (`docs/refs/characters/boss-nochain.png`)
 * and wore two cream patches over his sunglasses: a brow close to the fur
 * under it was swapped for a pale one, and in linear light every dark brow
 * on dark fur is close.
 */
import { describe, expect, it } from 'vitest';
import { Color } from 'three';
import { FACE_DRAW, FACE_RIGS } from '@roomate/content';
import { FACE_FRAGMENT_BODY } from './faceShader.ts';

const LUM = [0.299, 0.587, 0.114] as const;
const luminance = (c: Color): number => c.r * LUM[0] + c.g * LUM[1] + c.b * LUM[2];

/** The shader's rule for a brow over fur of value `under` (both as the eye sees them). */
function drawn(brow: Color, under: number): Color {
  const own = luminance(brow);
  const seen = Math.sqrt(own);
  const side = seen <= under && under > FACE_DRAW.browStep * 2 ? -1 : 1;
  const apart = under + side * Math.max(side * (seen - under), FACE_DRAW.browStep);
  return brow.clone().multiplyScalar((apart * apart) / own);
}

describe('brows', () => {
  const stroke = FACE_FRAGMENT_BODY.slice(
    FACE_FRAGMENT_BODY.indexOf('// ---- Brows'),
    FACE_FRAGMENT_BODY.indexOf('// ---- A bead of sweat'),
  );

  it('are filled with his own colour, never the pale one', () => {
    expect(stroke).toContain('vec3 bc = roomateFaceBrowColour * (apart * apart)');
    expect(stroke).toContain('col = mix(col, bc, brow * mask)');
    expect(stroke).not.toContain('vec3 far');
  });

  it.each(Object.entries(FACE_RIGS))('%s: dark brows stay dark on dark fur', (_id, rig) => {
    const brow = new Color(rig.brow.colour);
    const own = Math.sqrt(luminance(brow));
    /* From near-black mask up to mid-brown fur. */
    for (const under of [0.08, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]) {
      const seen = Math.sqrt(luminance(drawn(brow, under)));
      expect(Math.abs(seen - under)).toBeGreaterThan(FACE_DRAW.browStep - 1e-6);
      expect(seen).toBeLessThan(Math.max(own, under + FACE_DRAW.browStep) + 1e-6);
    }
  });
});
