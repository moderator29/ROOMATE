import { describe, expect, it } from 'vitest';
import { HOME_UNIT } from '@roomate/content';
import { landmarkAt, landmarkBox } from './draw/landmarks/anchors.ts';
import { cityDrawing } from './draw/city.ts';
import { projectorOf, toScreen } from './draw/projection.ts';
import { fitView, viewAt } from './motion.ts';
import { cityView } from './cityView.ts';
import { areaNames, nameWidth, placePins, signposts } from './pinLayout.ts';
import { REGISTRY, playerPoint } from './registry.ts';

const FRAME = { width: 390, height: 844, left: 0, right: 0, top: 64, bottom: 150 };
const DISTRICTS = cityDrawing().districts;
const CORE = DISTRICTS.filter((district) => district.centre.x < 800);
const CITY = fitView(
  CORE.map((district) => district.centre),
  FRAME,
  { margin: 40 },
);
/** Number 14's door, where a new player stands. */
const HOME = playerPoint(HOME_UNIT, null);
const ROW = 'mainland/riverside/market-row';

describe('names on the city view', () => {
  const names = areaNames(cityDrawing(), CITY, FRAME, HOME);

  it('writes every open district, and never one name over another', () => {
    for (const district of CORE.filter((entry) => entry.state === 'open'))
      expect(names.map((name) => name.district.id)).toContain(district.id);
    const p = projectorOf(CITY, FRAME);
    const spots = names.map((name) => ({ ...toScreen(p, name.at), name: name.district.name }));
    for (const [i, a] of spots.entries())
      for (const b of spots.slice(i + 1))
        expect(
          Math.abs(a.y - b.y) >= 24 || Math.abs(a.x - b.x) >= (a.name.length + b.name.length) * 3.8,
          `${a.name} and ${b.name}`,
        ).toBe(true);
  });

  it('never writes a name on a neighbour, or behind your own pin', () => {
    const p = projectorOf(CITY, FRAME);
    const you = toScreen(p, HOME);
    const outside = (d: (typeof DISTRICTS)[number], at: { x: number; z: number }) =>
      Math.hypot(
        Math.max(0, Math.abs(at.x - d.centre.x) - d.size.width / 2),
        Math.max(0, Math.abs(at.z - d.centre.z) - d.size.depth / 2),
      );
    for (const { district, at } of names) {
      /* Right under its own landmark a name can only be that landmark's. */
      const spot = toScreen(p, at);
      const behind = Math.abs(spot.x - you.x) < 30 && spot.y > you.y - 50 && spot.y < you.y;
      expect(behind, district.name).toBe(false);
      const foot = toScreen(p, landmarkAt(district));
      if (Math.hypot(spot.x - foot.x, spot.y - foot.y) < 60 && spot.y > foot.y) continue;
      const own = outside(district, at);
      const apart = DISTRICTS.filter(
        (other) =>
          Math.abs(other.centre.x - district.centre.x) >=
            (other.size.width + district.size.width) / 2 ||
          Math.abs(other.centre.z - district.centre.z) >=
            (other.size.depth + district.size.depth) / 2,
      );
      for (const other of apart)
        expect(outside(other, at), `${district.name} on ${other.name}`).toBeGreaterThanOrEqual(own);
    }
  });

  it('keeps The Ring Road off the clock of Tower Quay on the smallest phone', () => {
    const small = { width: 360, height: 740, left: 0, right: 0, top: 64, bottom: 150 };
    const view = cityView(small);
    const p = projectorOf(view, small);
    const road = areaNames(cityDrawing(), view, small, HOME).find(
      (name) => name.district.id === 'ring-road',
    );
    const quay = DISTRICTS.find((district) => district.id === 'tower-quay');
    if (road === undefined || quay === undefined) throw new Error('no name to read');
    const clock = landmarkBox(toScreen(p, landmarkAt(quay)), view.scale, quay.id);
    const right = toScreen(p, road.at).x + nameWidth(road.district.name) / 2;
    expect(right).toBeLessThan(clock.x0 + 4);
  });

  it('writes nothing under the keys in the corner', () => {
    const p = projectorOf(CITY, FRAME);
    for (const name of names) {
      const at = toScreen(p, name.at);
      expect(at.x > FRAME.width - 116 && at.y > FRAME.height - FRAME.bottom - 66).toBe(false);
    }
  });
});

describe('signposts', () => {
  const post = (x: number, z: number) =>
    signposts([{ id: 'x', name: 'X', mark: 'plane', at: { x, z } }], CITY, FRAME);

  it('stand only for what is off the screen, on the side it lies', () => {
    expect(post(0, 0)).toEqual([]);
    const [airport] = post(1400, 150);
    /* To the right, a little below level. */
    expect(airport?.turn).toBeGreaterThan(Math.PI / 4);
    expect(airport?.turn).toBeLessThan((Math.PI * 3) / 4);
  });
});

describe('pins', () => {
  it('leaves districts and bus stops out until they are asked for', () => {
    const view = viewAt({ x: -20, z: 15 }, 80, FRAME);
    const pins = placePins(REGISTRY.records, view, FRAME, 'destination', ROW, null);
    expect(pins.length).toBeGreaterThan(2);
    expect(pins.every((pin) => pin.record.source === 'place')).toBe(true);
    expect(pins.every((pin) => pin.record.kind !== 'district')).toBe(true);
    const transport = placePins(
      REGISTRY.records,
      view,
      FRAME,
      'destination',
      null,
      (record) => record.filter === 'transport',
    );
    expect(transport.some((pin) => pin.record.source === 'stop')).toBe(true);
  });

  it('gathers pins that would touch, and counts them', () => {
    const view = viewAt({ x: 0, z: 0 }, 400, FRAME);
    const pins = placePins(REGISTRY.records, view, FRAME, 'local', null, null);
    const p = projectorOf(view, FRAME);
    const spots = pins.map((pin) => toScreen(p, pin.at));
    for (const [i, a] of spots.entries())
      for (const b of spots.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(34);
    expect(pins.some((pin) => pin.more > 0)).toBe(true);
  });
});
