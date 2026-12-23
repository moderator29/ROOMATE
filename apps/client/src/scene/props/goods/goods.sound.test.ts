/**
 * Every good, looked over for the faults that were found in the first
 * pictures of the shop: pieces hanging in the air, labels shut away under
 * what they are stuck on, and words printed dark on dark.
 */

import { describe, expect, it } from 'vitest';
import { GOODS_IDS, GOODS_PROPS, type GoodsId } from '@roomate/content';
import { spun } from './form.ts';
import { goodsPieces } from './index.ts';
import { ART, type LabelId } from './labelArt.ts';
import { contrast, PATTERNS, type Piece, READABLE } from './piece.ts';
import { floating, uncovered } from './sound.ts';

/** Held up by something no eye reaches, or meant to float: each with its reason. */
const HANGS: Partial<Record<GoodsId, string>> = {
  'plate-set': 'each plate sits in the one under it, inside the stack',
  'snow-globe': 'snow, in its water',
  'lava-lamp': 'wax, in its liquid',
  'perfume-bottle': 'scent, in its glass',
};

/** A thing's prints that somebody is meant to read. */
const read = (pieces: readonly Piece[]): Piece[] =>
  pieces.filter((piece) => piece.label !== undefined && !PATTERNS.has(piece.label));

describe('a good is put together', () => {
  it.each(GOODS_IDS.filter((id) => HANGS[id] === undefined))('%s has nothing in the air', (id) => {
    const { width, depth, height } = GOODS_PROPS[id];
    const big = Math.max(width, depth, height);
    for (const fine of [true, false]) {
      /* Four millimetres between two pieces of a mug is a gap; on a bunk bed it is a joint. */
      const gap = Math.max(0.003, big * 0.008) * (fine ? 1 : 1.6);
      const loose = floating(goodsPieces(id, fine), gap);
      expect(
        loose.map((at) => at.toArray().map((n) => n.toFixed(3))),
        fine ? 'near' : 'across the shop',
      ).toEqual([]);
    }
  });

  it.each(GOODS_IDS)('%s shows its label', (id) => {
    for (const fine of [true, false]) {
      const pieces = goodsPieces(id, fine);
      const seen = read(pieces).map((label) => uncovered(label, pieces));
      if (seen.length === 0) continue;
      /* One is clear to read; any behind it still shows. */
      expect(Math.max(...seen), fine ? 'near' : 'across the shop').toBeGreaterThan(0.85);
      expect(Math.min(...seen), fine ? 'near' : 'across the shop').toBeGreaterThan(0.3);
    }
  });

  it.each(GOODS_IDS)('%s is printed on paper pale enough to read, in every colour', (id) => {
    GOODS_PROPS[id].ways.forEach((_, way) => {
      for (const { colour, label } of read(goodsPieces(id, true, way))) {
        expect(contrast(colour), `${String(label)} on ${colour}`).toBeGreaterThanOrEqual(READABLE);
      }
    });
  });
});

describe('a label on a squared bottle', () => {
  it('is laid by distance round the skin, so no letter is pulled wider than its neighbour', () => {
    const shape = spun(
      [
        [0.05, 0],
        [0.05, 0.1],
      ],
      6,
      { square: 4, deep: 0.8, arc: 1.7 },
    );
    const spots = shape.getAttribute('position');
    const uv = shape.getAttribute('uv');
    const pulled = Array.from({ length: 6 }, (_, i) => {
      const far = Math.hypot(spots.getX(i + 1) - spots.getX(i), spots.getZ(i + 1) - spots.getZ(i));
      return far / (uv.getX(i + 1) - uv.getX(i));
    });
    expect(Math.max(...pulled) / Math.min(...pulled)).toBeCloseTo(1, 3);
  });
});

describe('the patterns', () => {
  it('are all labels on the sheet', () => {
    for (const id of PATTERNS) expect(Object.keys(ART) as LabelId[]).toContain(id);
  });
});
