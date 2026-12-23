/** Light and shade on the floor have no edge: a close camera shows one as a sheet of card. */

import { describe, expect, it } from 'vitest';
import { composeMatrix, decal, disc, lightPool, paintParts, placeParts } from './shapes.tsx';

const HERE = composeMatrix([0, 0, 0], [0, 0, 0]);

describe('a soft patch on the floor', () => {
  it.each([
    ['a shadow', [decal('#000000', [0, 0, 0], [2, 1], { surface: 'soft', opacity: 0.3 })], 0.3],
    ['a lamp', lightPool('#ffcc88', [0, 0, 0], 1), 1],
  ] as const)('is full in the middle and nothing at the rim: %s', (_what, parts, full) => {
    const [mesh] = paintParts(placeParts(parts, HERE));
    const colour = mesh?.geometry.getAttribute('color');
    const at = mesh?.geometry.getAttribute('position');
    if (colour === undefined || at === undefined) throw new Error('nothing drawn');
    expect(colour.itemSize).toBe(4);
    const seen = Array.from({ length: at.count }, (_, i) => ({
      out: Math.hypot(at.getX(i), at.getZ(i)),
      alpha: colour.getW(i),
    }));
    const far = Math.max(...seen.map(({ out }) => out));
    for (const { alpha } of seen.filter(({ out }) => out > far * 0.95)) expect(alpha).toBe(0);
    expect(Math.max(...seen.filter(({ out }) => out < 0.01).map(({ alpha }) => alpha))).toBeCloseTo(
      full,
      5,
    );
    /* It faces up. */
    const [a, b, c] = [0, 1, 2].map((i) => [at.getX(i), at.getZ(i)] as const);
    if (a === undefined || b === undefined || c === undefined) throw new Error('no face');
    expect((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])).toBeGreaterThan(0);
  });

  it('leaves a painted rug its edge', () => {
    const [rug] = paintParts(placeParts([decal('#aa3322', [0, 0, 0], [2, 1])], HERE));
    expect(rug?.geometry.getAttribute('position').count).toBe(6);
    const [spot] = paintParts(placeParts([disc('#aa3322', [0, 0, 0], 1)], HERE));
    expect(spot?.geometry.getAttribute('position').count).toBe(42);
  });
});
