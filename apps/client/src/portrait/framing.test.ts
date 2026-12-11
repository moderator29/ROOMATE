import { describe, expect, it } from 'vitest';
import {
  PORTRAIT_SUPERSAMPLE,
  PORTRAIT_VARIANTS,
  PORTRAIT_VARIANT_NAMES,
  frameAspect,
  headAndShoulders,
  portraitDistance,
} from './framing.ts';

/**
 * The arithmetic behind the portraits.
 *
 * It is worth testing because nothing downstream of it complains: get the
 * distance wrong and the tool still writes nineteen PNGs, all of them subtly
 * mis-framed, and the only reviewer is somebody squinting at a contact sheet.
 * The first batch went out with five raccoons shrunk into the middle of their
 * tile for exactly that reason.
 */
describe('portraitDistance', () => {
  const lens = { pixels: { width: 100, height: 100 }, fov: 90, fill: 1 };

  it('puts the camera where the subject exactly fills a square frame', () => {
    // At 90 degrees the half-angle is 45, so the frame is as tall as the
    // camera is far: a subject of height 2 fills a square frame at distance 1.
    expect(portraitDistance({ height: 2, width: 2 }, lens, 1)).toBeCloseTo(1, 6);
  });

  it('stands back further for a smaller fill', () => {
    const tight = portraitDistance({ height: 2, width: 2 }, { ...lens, fill: 1 }, 1);
    const loose = portraitDistance({ height: 2, width: 2 }, { ...lens, fill: 0.5 }, 1);
    expect(loose).toBeCloseTo(tight * 2, 6);
  });

  it('stands back further for a smaller fill when the width does not bind', () => {
    // The same claim as above, with a subject far too narrow for the width
    // term to be the answer — otherwise a fill that multiplied instead of
    // dividing would pass, because the width term would quietly rescue it.
    const tight = portraitDistance({ height: 2, width: 0.1 }, { ...lens, fill: 1 }, 1);
    const loose = portraitDistance({ height: 2, width: 0.1 }, { ...lens, fill: 0.5 }, 1);
    expect(loose).toBeCloseTo(tight * 2, 6);
  });

  it('stands back further for a longer lens', () => {
    const wide = portraitDistance({ height: 2, width: 2 }, { ...lens, fov: 90 }, 1);
    const long = portraitDistance({ height: 2, width: 2 }, { ...lens, fov: 30 }, 1);
    expect(long).toBeGreaterThan(wide);
  });

  it('solves for width when the frame is narrower than the subject is wide', () => {
    // A frame half as wide as it is tall, and a subject as wide as it is
    // tall: the width is what binds, and it binds by exactly the aspect.
    const square = portraitDistance({ height: 2, width: 2 }, lens, 1);
    const narrow = portraitDistance({ height: 2, width: 2 }, lens, 0.5);
    expect(narrow).toBeCloseTo(square * 2, 6);
  });

  it('ignores a width that fits anyway', () => {
    const tall = portraitDistance({ height: 2, width: 0.2 }, lens, 1);
    expect(tall).toBeCloseTo(portraitDistance({ height: 2, width: 2 }, lens, 1), 6);
  });

  it('never returns less than the height alone would need', () => {
    for (const width of [0, 0.5, 1, 2, 5]) {
      const solved = portraitDistance({ height: 2, width }, lens, 1);
      expect(solved).toBeGreaterThanOrEqual(portraitDistance({ height: 2, width: 0 }, lens, 1));
    }
  });
});

describe('headAndShoulders', () => {
  it('runs from the crown down past the shoulders', () => {
    const crop = headAndShoulders(2, 1, 0.5);
    // Crown 2, shoulders 1, half a span of chest below them: 0.5 to 2.
    expect(crop.height).toBeCloseTo(1.5, 6);
    expect(crop.centreY).toBeCloseTo(1.25, 6);
  });

  it('keeps the crown at the top of the crop', () => {
    const crop = headAndShoulders(2, 1, 0.5);
    expect(crop.centreY + crop.height / 2).toBeCloseTo(2, 6);
  });

  it('takes more chest for a larger chest fraction', () => {
    expect(headAndShoulders(2, 1, 0.9).height).toBeGreaterThan(headAndShoulders(2, 1, 0.3).height);
  });

  it('survives a rig whose shoulders are above its crown', () => {
    const crop = headAndShoulders(1, 1.4);
    expect(Number.isFinite(crop.height)).toBe(true);
    expect(Number.isFinite(crop.centreY)).toBe(true);
    expect(crop.height).toBeGreaterThan(0);
  });
});

describe('the shots themselves', () => {
  it('names every variant it defines', () => {
    expect([...PORTRAIT_VARIANT_NAMES].sort()).toEqual(Object.keys(PORTRAIT_VARIANTS).sort());
  });

  it('keeps the body shot at the ratio every call site draws it at', () => {
    // `RaccoonMark variant="body"` renders `size` by `size * 1.45`. A
    // portrait at any other ratio would be letterboxed inside its own box.
    expect(1 / frameAspect(PORTRAIT_VARIANTS.body)).toBeCloseTo(1.45, 2);
  });

  it('keeps the head shot square', () => {
    expect(frameAspect(PORTRAIT_VARIANTS.head)).toBe(1);
  });

  it('covers the largest call site on a 2x screen', () => {
    // `Avatar size={88}` on the profile screen draws its mark at 82 CSS
    // pixels; the confrontation draws a body at 96 by 139.
    expect(PORTRAIT_VARIANTS.head.pixels.width).toBeGreaterThanOrEqual(82 * 2);
    expect(PORTRAIT_VARIANTS.body.pixels.width).toBeGreaterThanOrEqual(96 * 2);
    expect(PORTRAIT_VARIANTS.body.pixels.height).toBeGreaterThanOrEqual(139 * 2);
  });

  it('is supersampled, which is the only antialiasing a software card gives', () => {
    // The booth renders at this multiple and `sharp` resizes down. At 1 the
    // tool still writes a full set of portraits; they are simply jagged, and
    // nothing else would ever say so.
    expect(PORTRAIT_SUPERSAMPLE).toBeGreaterThanOrEqual(2);
    expect(Number.isInteger(PORTRAIT_SUPERSAMPLE)).toBe(true);
  });

  it('leaves air around the subject in both shots', () => {
    for (const name of PORTRAIT_VARIANT_NAMES) {
      expect(PORTRAIT_VARIANTS[name].fill).toBeGreaterThan(0.5);
      expect(PORTRAIT_VARIANTS[name].fill).toBeLessThan(1);
    }
  });
});
