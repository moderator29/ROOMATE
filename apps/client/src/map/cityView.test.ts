/** The first picture: the city fills it, and every district in it has a name. */

import { describe, expect, it } from 'vitest';
import { cityView } from './cityView.ts';
import { cityDrawing } from './draw/city.ts';
import { projectorOf, toScreen, type MapFrame } from './draw/projection.ts';
import { areaNames } from './pinLayout.ts';

const HOME = { x: -18, z: 19 };
const drawing = cityDrawing();
/** The peek's own height, read off the running app at each size. */
const PHONES: readonly (readonly [string, MapFrame])[] = [
  ['390x844', { width: 390, height: 844, left: 0, right: 0, top: 64, bottom: 150 }],
  ['360x740', { width: 360, height: 740, left: 0, right: 0, top: 64, bottom: 150 }],
];

/** Shares of the free screen the drawn districts cover, across and down. Scenery does not count. */
export function filled(frame: MapFrame): { readonly across: number; readonly down: number } {
  const p = projectorOf(cityView(frame), frame);
  const wide = frame.width - frame.left - frame.right;
  const tall = frame.height - frame.top - frame.bottom;
  const at = drawing.solids
    .filter((solid) => solid.state !== 'scenery')
    .map((solid) => toScreen(p, solid))
    .filter((point) => point.x > 0 && point.x < frame.width);
  const xs = at.map((point) => point.x);
  const ys = at.map((point) => point.y);
  return {
    across: (Math.max(...xs) - Math.min(...xs)) / wide,
    down: (Math.max(...ys) - Math.min(...ys)) / tall,
  };
}

describe('the city, as the map opens', () => {
  it.each(PHONES)('fills at least 70 percent of the free screen both ways at %s', (_, frame) => {
    const { across, down } = filled(frame);
    expect(across).toBeGreaterThanOrEqual(0.7);
    expect(down).toBeGreaterThanOrEqual(0.7);
  });

  it.each(PHONES)('names every district it shows at %s', (_, frame) => {
    const view = cityView(frame);
    const names = areaNames(drawing, view, frame, HOME).map((name) => name.district.id);
    for (const district of drawing.districts.filter((entry) => entry.centre.x < 800))
      expect(names, district.name).toContain(district.id);
  });
});
