import { describe, expect, it } from 'vitest';
import { buyable } from '../buyables.js';
import { GOODS_IDS, GOODS_PROPS, goodsProp } from './goods.js';
import { GOODS_MODELLED } from './goodsIds.js';
import { GOODS_HELD_BACK, hasGoodsModel } from './goodsSale.js';
import { GOODS_TONE } from './goodsTones.js';

const TONES = new Set<string>(Object.values(GOODS_TONE));

describe('the goods registry', () => {
  it.each(GOODS_IDS)('%s is a thing the shops sell, to keep and not to wear', (id) => {
    const thing = buyable(id);
    expect(thing).toBeDefined();
    expect(thing?.consumable).toBe(false);
    expect(thing?.wearSlot).toBeUndefined();
  });

  it.each(GOODS_IDS)('%s comes in two to four colourways, every tone from the palette', (id) => {
    const { ways } = GOODS_PROPS[id];
    expect(ways.length).toBeGreaterThanOrEqual(2);
    expect(ways.length).toBeLessThanOrEqual(4);
    for (const way of ways) {
      for (const tone of way) expect(TONES.has(tone), `${id}: ${tone}`).toBe(true);
    }
    expect(new Set(ways.map((way) => way.join(' '))).size).toBe(ways.length);
  });

  it.each(GOODS_IDS)('%s has been measured, so it is fit to sell', (id) => {
    const { width, depth, height, triangles } = GOODS_PROPS[id];
    for (const value of [width, depth, height, triangles]) expect(value).toBeGreaterThan(0);
    expect(hasGoodsModel(id)).toBe(!Object.hasOwn(GOODS_HELD_BACK, id));
  });

  it('gives the same model to a thing sold under two ids', () => {
    for (const [other, id] of [
      ['fast-kettle', 'kettle-fast'],
      ['bluetooth-speaker', 'bluetooth-speaker-small'],
      ['desk-radio', 'desk-radio-fm'],
    ] as const) {
      expect(buyable(other), other).toBeDefined();
      expect(goodsProp(other)).toBe(GOODS_PROPS[id]);
    }
  });

  it('answers for a sale from the bare list, which is every row', () => {
    expect([...GOODS_MODELLED].sort()).toEqual([...GOODS_IDS].sort());
  });

  it('does not sell what is held back, and keeps its model', () => {
    for (const [id, why] of Object.entries(GOODS_HELD_BACK)) {
      expect(why.length, id).toBeGreaterThan(0);
      expect(hasGoodsModel(id), id).toBe(false);
      expect(goodsProp(id), id).toBeDefined();
    }
  });

  it('has no model for a thing nobody has made', () => {
    expect(hasGoodsModel('grand-piano-of-regret')).toBe(false);
  });
});
