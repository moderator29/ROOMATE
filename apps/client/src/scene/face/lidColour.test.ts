/**
 * A lid held shut is the colour of what it closes over.
 *
 * The Student asleep read as wide awake (22 December): a shut lid was drawn
 * lighter than his mask by the blink's lift, and filling a round lens that
 * is a pale disc, which at any distance is an open eye. The lift is a
 * blink's: it goes as the lid closes.
 */
import { describe, expect, it } from 'vitest';
import { Color } from 'three';
import { FACE_DRAW, FACE_RIGS, type FaceRig } from '@roomate/content';
import { FACE_FRAGMENT_BODY } from './faceShader.ts';

/** The shader's rule for the cover a lid is drawn in, with the lid `open` from 0 to 1. */
function lidCover(rig: FaceRig, open: number): Color {
  const lift = FACE_DRAW.lidLift * Math.min(1, Math.max(0, open));
  const lid = new Color(rig.eye.lid);
  lid.setRGB(lid.r + lift, lid.g + lift, lid.b + lift);
  return rig.eye.style === 'open' ? lid : new Color(rig.lens?.colour ?? rig.eye.lid);
}

/** What the lid closes over: the mask fur, or the lens the eye is behind. */
function closesOver(rig: FaceRig): Color {
  return rig.eye.style === 'open'
    ? new Color(rig.eye.lid)
    : new Color(rig.lens?.colour ?? rig.eye.lid);
}

const apart = (a: Color, b: Color): number => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

describe('lids', () => {
  const eyes = FACE_FRAGMENT_BODY.slice(
    FACE_FRAGMENT_BODY.indexOf('// ---- Eyes'),
    FACE_FRAGMENT_BODY.indexOf('// ---- Brows'),
  );

  it('lift only as far as the lid is open', () => {
    expect(eyes).toContain(
      `vec3 lidCol = roomateFaceLid + vec3(${FACE_DRAW.lidLift.toFixed(4)}) * clamp(lid, 0.0, 1.0);`,
    );
    expect(eyes).toContain('vec3 under = mix(mix(lidCol, roomateFaceLensColour, tinted), lidCol, overFrame);');
  });

  it('carry a lash line never lighter than the lid', () => {
    expect(eyes).toContain(
      `vec3 lashCol = min(vec3(0.05, 0.04, 0.04), under * ${FACE_DRAW.lashUnderLid.toFixed(4)});`,
    );
    expect(FACE_DRAW.lashUnderLid).toBeLessThan(1);
  });

  for (const style of ['open', 'tinted', 'hidden'] as const) {
    const rigs = Object.entries(FACE_RIGS).filter(([, rig]) => rig.eye.style === style);

    it(`${style}: held shut, a lid is the colour it closes over`, () => {
      expect(rigs.length).toBeGreaterThan(0);
      for (const [id, rig] of rigs) {
        expect(apart(lidCover(rig, 0), closesOver(rig)), id).toBeLessThan(0.01);
      }
    });
  }

  it('still flash lighter in a blink on a bare face', () => {
    for (const [id, rig] of Object.entries(FACE_RIGS)) {
      if (rig.eye.style !== 'open') continue;
      expect(apart(lidCover(rig, 0.5), closesOver(rig)), id).toBeGreaterThan(0.1);
    }
  });
});
