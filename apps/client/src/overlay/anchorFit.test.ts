/**
 * The clamp, on its own.
 *
 * A bubble at the top right slid behind the pause button and lost its last
 * word, photographed at 780x360 in `docs/screens/expression`. The cause was
 * arithmetic: the clamp knew where the glass was and nothing about the
 * controls standing on it. These are the numbers of that bug, so it cannot
 * come back quietly — every assertion here fails if the inset is dropped
 * from the sum again.
 *
 * No DOM: `fitAnchorAt` asks a label only how wide it is and whether it is
 * drawn, which is what makes it testable without a browser.
 */

import { describe, expect, it } from 'vitest';
import {
  MARGIN,
  TAIL_CORNER,
  fitAnchorAt,
  type AnchorInset,
  type AnchorLabel,
} from './anchorFit.ts';

/** The smallest phone we play on, held sideways. `CLAUDE.md` §3. */
const SMALL = { width: 780, height: 360 };

/**
 * The right-hand rail on that phone: the pause button is `--s-3` (12) from
 * the edge and `--touch-min` (44) across, and a label keeps 8 off it.
 */
const RAIL = 12 + 44 + 8;
const CONTROLS: AnchorInset = { left: MARGIN, right: RAIL };

/** A shout at its widest: `hud.module.css` caps one at 164 under 430px. */
const SHOUT = 164;

function label(width: number, visibility = ''): AnchorLabel {
  return { offsetWidth: width, style: { visibility } };
}

/** Where the label's own right-hand edge lands once it has slid. */
function rightEdgeOf(width: number, x: number, shift: number): number {
  return x + shift + width / 2;
}

describe('fitAnchorAt', () => {
  it('keeps a shout clear of the controls on the right edge', () => {
    const x = 740;
    const fit = fitAnchorAt(label(SHOUT), x, 120, SMALL.width, SMALL.height, CONTROLS);
    expect(rightEdgeOf(SHOUT, x, fit.shift)).toBeLessThanOrEqual(SMALL.width - RAIL);
    // And it really did move: a test that passes because nothing happened
    // would pass with the inset deleted as well.
    expect(fit.shift).toBeLessThan(0);
  });

  it('stops at the screen edge when no inset is handed in', () => {
    const x = 740;
    const fit = fitAnchorAt(label(SHOUT), x, 120, SMALL.width, SMALL.height);
    expect(rightEdgeOf(SHOUT, x, fit.shift)).toBeCloseTo(SMALL.width - MARGIN, 5);
  });

  it('leaves a label alone where the controls are nowhere near it', () => {
    const fit = fitAnchorAt(label(SHOUT), 390, 120, SMALL.width, SMALL.height, CONTROLS);
    expect(fit.shift).toBe(0);
  });

  it('keeps the left edge clear by its own inset, not the right one', () => {
    const x = 20;
    const fit = fitAnchorAt(label(SHOUT), x, 120, SMALL.width, SMALL.height, CONTROLS);
    expect(x + fit.shift - SHOUT / 2).toBeCloseTo(MARGIN, 5);
  });

  it('still hands back a number for a label wider than the band it has', () => {
    const wide = SMALL.width;
    const fit = fitAnchorAt(label(wide), 700, 120, SMALL.width, SMALL.height, CONTROLS);
    expect(Number.isFinite(fit.shift)).toBe(true);
  });

  it('gives up on a speaker who has walked out of shot, inset or not', () => {
    const fit = fitAnchorAt(label(SHOUT), 900, 120, SMALL.width, SMALL.height, CONTROLS);
    expect(fit.off).toBe(true);
    expect(fit.shift).toBe(0);
  });

  it('draws a speaker who is in shot at the very edge of the frame', () => {
    const fit = fitAnchorAt(label(SHOUT), SMALL.width, 120, SMALL.width, SMALL.height, CONTROLS);
    expect(fit.off).toBe(false);
  });

  it('gives up on a label its own layer has hidden', () => {
    const fit = fitAnchorAt(label(SHOUT, 'hidden'), 390, 120, SMALL.width, SMALL.height, CONTROLS);
    expect(fit.off).toBe(true);
  });
});

describe('a speech bubble 20 px from either edge', () => {
  /* A notch of 44 on the left, as an iPhone held sideways has, and the pause rail on the right. */
  const NOTCHED: AnchorInset = { left: 44 + MARGIN, right: RAIL };
  const BUBBLE = 190;

  for (const [name, x] of [
    ['left', 20],
    ['right', SMALL.width - 20],
  ] as const) {
    it(`keeps the whole box inside the safe area at the ${name} edge`, () => {
      const fit = fitAnchorAt(label(BUBBLE), x, 120, SMALL.width, SMALL.height, NOTCHED);
      const left = x + fit.shift - BUBBLE / 2;
      const right = x + fit.shift + BUBBLE / 2;
      expect(fit.off).toBe(false);
      expect(left).toBeGreaterThanOrEqual(NOTCHED.left - 1e-6);
      expect(right).toBeLessThanOrEqual(SMALL.width - NOTCHED.right + 1e-6);
    });

    it(`slides the tail back towards the speaker at the ${name} edge, short of the corner`, () => {
      const fit = fitAnchorAt(label(BUBBLE), x, 120, SMALL.width, SMALL.height, NOTCHED);
      const tipAt = x + fit.shift + fit.tail;
      const reach = BUBBLE / 2 - TAIL_CORNER;
      expect(Math.abs(fit.tail)).toBeLessThanOrEqual(reach + 1e-6);
      /* As close to the speaker as the box allows: on him, or at the corner nearest him. */
      expect(Math.abs(tipAt - x)).toBeCloseTo(Math.max(0, Math.abs(fit.shift) - reach), 5);
      expect(Math.sign(fit.tail)).toBe(-Math.sign(fit.shift));
    });
  }

  it('leaves the tail in the middle when the box has not had to move', () => {
    const fit = fitAnchorAt(
      label(BUBBLE),
      SMALL.width / 2,
      120,
      SMALL.width,
      SMALL.height,
      NOTCHED,
    );
    expect(fit.shift).toBe(0);
    expect(fit.tail).toBe(0);
  });
});
