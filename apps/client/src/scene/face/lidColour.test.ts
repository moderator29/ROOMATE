/**
 * A lid held shut is the colour of what it closes over, and still an eye.
 *
 * The Student asleep read as wide awake (22 December): a shut lid was drawn
 * lighter than his mask by the blink's lift, and filling a round lens that
 * is a pale disc, which at any distance is an open eye. The lift is a
 * blink's: it goes as the lid closes.
 *
 * These ask the terms the shader's source is built from (`lidRule.ts`), not
 * a copy of them.
 */
import { describe, expect, it } from 'vitest';
import { Color } from 'three';
import { FACE_DRAW, FACE_RIGS, type FaceRig } from '@roomate/content';
import { FACE_FRAGMENT_BODY } from './faceShader.ts';
import { LASH_COLOUR, LID_COLOUR, LID_COVER, type LidValues, type Term } from './lidRule.ts';

type Rgb = readonly [number, number, number];
const CHANNELS = [0, 1, 2] as const;
const rgb = (hex: number): Rgb => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};
const all = (term: Term, values: LidValues): Rgb =>
  CHANNELS.map((channel) => term.at(values, channel)) as unknown as Rgb;
const apart = (a: Rgb, b: Rgb): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const value = (c: Rgb): number => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;

/** What the shader draws over a rig's eye with the lid `open` from 0 to 1, and the lash line on it. */
function drawn(rig: FaceRig, open: number): { cover: Rgb; lash: Rgb } {
  const lidCol = all(LID_COLOUR, { roomateFaceLid: rgb(rig.eye.lid), lid: open });
  const cover = all(LID_COVER, {
    lidCol,
    roomateFaceLensColour: rgb(rig.lens?.colour ?? rig.eye.lid),
    tinted: rig.eye.style === 'open' ? 0 : 1,
    overFrame: 0,
  });
  return { cover, lash: all(LASH_COLOUR, { under: cover }) };
}

const rigs = Object.entries(FACE_RIGS);
const bare = rigs.filter(([, rig]) => rig.eye.style === 'open');

describe('lids', () => {
  it('are what the shader is built from', () => {
    expect(FACE_FRAGMENT_BODY).toContain(`vec3 lidCol = ${LID_COLOUR.glsl};`);
    expect(FACE_FRAGMENT_BODY).toContain(`vec3 under = ${LID_COVER.glsl};`);
    expect(FACE_FRAGMENT_BODY).toContain(`vec3 lashCol = ${LASH_COLOUR.glsl};`);
  });

  it.each(bare)('%s: held shut, the lid is the mask it closes over', (_id, rig) => {
    expect(apart(drawn(rig, 0).cover, rgb(rig.eye.lid))).toBeLessThan(0.01);
  });

  it.each(bare)('%s: half way through a blink the lid still flashes lighter', (_id, rig) => {
    expect(value(drawn(rig, 0.5).cover) - value(rgb(rig.eye.lid))).toBeGreaterThan(
      FACE_DRAW.lidLift * 0.4,
    );
  });

  it.each(rigs)('%s: a shut eye is an arc, never nothing', (_id, rig) => {
    const { cover, lash } = drawn(rig, 0);
    /* As the eye sees it: the line stands off the lid by a step that reads. */
    const seen = Math.abs(Math.sqrt(value(lash)) - Math.sqrt(value(cover)));
    expect(seen).toBeGreaterThan(0.04);
  });

  it.each(bare)('%s: open, the lash line is the dark one it always was', (_id, rig) => {
    const { lash } = drawn(rig, 1);
    expect(apart(lash, [0.05, 0.04, 0.04])).toBeLessThan(1e-6);
  });
});
