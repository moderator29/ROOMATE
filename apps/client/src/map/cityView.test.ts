/** The first picture: the city fills it, and every district in it has a name. */

import { describe, expect, it } from 'vitest';
import { HOME_UNIT } from '@roomate/content';
import { cityView, placeSpan } from './cityView.ts';
import { cityDrawing } from './draw/city.ts';
import { landmarkAt, landmarkBox, landmarkPx } from './draw/landmarks/anchors.ts';
import { projectorOf, toScreen, type MapFrame } from './draw/projection.ts';
import { areaNames } from './pinLayout.ts';
import { playerPoint } from './registry.ts';

const HOME = playerPoint(HOME_UNIT, null);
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

  it.each(PHONES)('cuts no landmark at the side of the screen at %s', (_, frame) => {
    const view = cityView(frame);
    const p = projectorOf(view, frame);
    const half = landmarkPx(view.scale) * 0.46;
    for (const district of drawing.districts.filter((entry) => entry.centre.x < 800)) {
      const { x } = toScreen(p, landmarkAt(district));
      expect(x - half, district.name).toBeGreaterThanOrEqual(0);
      expect(x + half, district.name).toBeLessThanOrEqual(frame.width);
    }
  });

  it('names every district it shows on a phone of the usual size', () => {
    const [, frame] = PHONES[0] ?? ['', null];
    if (frame === null) throw new Error('no phone');
    const names = areaNames(drawing, cityView(frame), frame, HOME).map((name) => name.district.id);
    for (const district of drawing.districts.filter((entry) => entry.centre.x < 800))
      expect(names, district.name).toContain(district.id);
  });

  it.each([
    ...PHONES,
    ['844x390', { width: 844, height: 390, left: 388, right: 0, top: 44, bottom: 30 }] as const,
  ])('names what is open, and writes over no landmark for what is shut, at %s', (_, frame) => {
    const view = cityView(frame);
    const p = projectorOf(view, frame);
    const names = areaNames(drawing, view, frame, HOME);
    for (const open of drawing.districts.filter(
      (entry) => entry.state === 'open' && entry.centre.x < 800,
    ))
      expect(names.map((name) => name.district.id)).toContain(open.id);
    for (const { district, at } of names.filter((name) => name.district.state !== 'open')) {
      const spot = toScreen(p, at);
      for (const other of drawing.districts) {
        const box = landmarkBox(toScreen(p, landmarkAt(other)), view.scale, other.id);
        const on = spot.x > box.x0 && spot.x < box.x1 && spot.y > box.y0 && spot.y < box.y1;
        expect(on, `${district.name} on ${other.name}`).toBe(false);
      }
    }
  });

  it.each([
    ['1180x820', { width: 1180, height: 820, left: 388, right: 0, top: 44, bottom: 30 }],
    ['1440x900', { width: 1440, height: 900, left: 388, right: 0, top: 44, bottom: 30 }],
    ['820x1180', { width: 820, height: 1180, left: 0, right: 0, top: 64, bottom: 150 }],
  ])('keeps every open name on the map and clear of the zoom keys at %s', (_, frame) => {
    const view = cityView(frame);
    const p = projectorOf(view, frame);
    const names = areaNames(drawing, view, frame, HOME);
    const near = drawing.districts.filter(
      (entry) => entry.state === 'open' && entry.centre.x < 800 && entry.id !== 'larkhill',
    );
    for (const open of near) expect(names.map((name) => name.district.id)).toContain(open.id);
    for (const name of names) {
      const at = toScreen(p, name.at);
      const under =
        at.x > frame.width - 172 && at.y > frame.height - (frame.left > 0 ? 0 : frame.bottom) - 120;
      expect(under, name.district.name).toBe(false);
      expect(at.y, name.district.name).toBeLessThan(frame.height - frame.bottom);
    }
  });

  it('stands back far enough to see the whole of a big place', () => {
    const terminal = 'mainland/riverside/airport-edge/terminal-block/riverside-international';
    expect(placeSpan(terminal, 34)).toBeGreaterThan(60);
    expect(placeSpan('nowhere/at/all', 34)).toBe(34);
  });
});
