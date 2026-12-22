import { describe, expect, it } from 'vitest';
import {
  GOODS_WINDOW_NAMES,
  GOODS_WINDOWS,
  type GoodsWindowName,
  hasGoodsModel,
} from '@roomate/content';
import { paintParts } from '../shapes.tsx';
import { frontAt } from './GoodsWindows.tsx';
import { atTheGlass, type PlacedWindow, placedWindow, windowWidth } from './window.ts';

/** Glass each side of the door, in metres, and the triangles the front may spend. */
const FRONTS: Readonly<Record<GoodsWindowName, readonly [glass: number, triangles: number]>> = {
  fullbar: [5.85, 2_700],
  callbox: [2.1, 2_200],
  'late-bloom': [2.1, 3_000],
  'tumble-box': [2.1, 2_700],
  'well-kept': [2.1, 4_500],
  'velvet-hour': [2.1, 7_008],
  'dog-ear-books': [2.1, 7_500],
  'still-open': [2.1, 3_930],
  'aisle-nine': [9.05, 18_458],
  nestwell: [9.05, 5_076],
  'late-shelf': [3.06, 3_000],
  'half-moon-books': [5.66, 3_000],
  'thimble-and-twine': [4.97, 3_000],
  'second-thread': [3.39, 3_000],
  'penny-loaf': [2.18, 2_500],
  'copper-kettle': [3.66, 2_500],
};

const at = (name: GoodsWindowName, x = 0): PlacedWindow => ({
  name,
  at: [x, 0, 0],
  turn: 0,
  aside: 2.3,
});
const weigh = (meshes: ReturnType<typeof paintParts>): number =>
  meshes.reduce((sum, { geometry }) => sum + geometry.getAttribute('position').count / 3, 0);

describe.each(GOODS_WINDOW_NAMES)('the window of %s', (name) => {
  const [glass, triangles] = FRONTS[name];
  const sides = GOODS_WINDOWS[name];

  it('shows six to ten things it can sell, inside its own glass', () => {
    const shown = sides.flat();
    expect(shown.length).toBeGreaterThanOrEqual(6);
    expect(shown.length).toBeLessThanOrEqual(10);
    for (const { id } of shown) expect(hasGoodsModel(id), id).toBe(true);
    for (const side of sides) expect(windowWidth(side)).toBeLessThan(glass);
  });

  it('keeps to what the front may spend', () => {
    const cost = weigh(paintParts(placedWindow(at(name))));
    expect(cost).toBeLessThanOrEqual(triangles);
  });

  it('shows two to four of them in full at the glass, for 6,000 triangles and three calls', () => {
    const full = atTheGlass(name);
    expect(full.size).toBeGreaterThanOrEqual(2);
    expect(full.size).toBeLessThanOrEqual(4);
    const [far, near] = [false, true].map((close) => paintParts(placedWindow(at(name), close)));
    if (far === undefined || near === undefined) throw new Error('no window');
    expect(weigh(near) - weigh(far)).toBeLessThanOrEqual(6_000);
    expect(near.length - far.length).toBeLessThanOrEqual(3);
  });
});

describe('the windows of a floor', () => {
  const floor = GOODS_WINDOW_NAMES.map((name, i) => at(name, i * 9));

  it('are three calls together, however many shops there are', () => {
    const meshes = paintParts(floor.flatMap((one) => placedWindow(one)));
    expect(meshes.map(({ surface }) => surface).sort()).toEqual(['glow', 'goods-print', 'solid']);
  });

  it('are in full only where he stands, and not given up at the first step back', () => {
    expect(frontAt(floor, [9, 1, 2.5], -1)).toBe(1);
    expect(frontAt(floor, [9, 1, 6], -1)).toBe(-1);
    expect(frontAt(floor, [9, 1, 3.5], -1)).toBe(-1);
    expect(frontAt(floor, [9, 1, 3.5], 1)).toBe(1);
    /* The floor above. */
    expect(frontAt(floor, [9, 6, 2.5], -1)).toBe(-1);
  });
});
