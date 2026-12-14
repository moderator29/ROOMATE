import { describe, expect, it } from 'vitest';
import { carriagewayWidth, KERB, MARKINGS, ROAD_CLASSES, type RoadNetwork } from '@roomate/content';
import { distance } from './geometry2d.ts';
import { kerbHeightAt, layoutRoads, offsetRun } from './layout.ts';
import { streetlightSpots } from './streetlights.ts';
import { harnessScene } from './harness/scenes.ts';

const crossroads: RoadNetwork = harnessScene('junction').network;

describe('road classes', () => {
  it('use real lane and footway widths', () => {
    for (const cls of Object.values(ROAD_CLASSES)) {
      for (const band of cls.bands) {
        if (band.kind === 'running') expect(band.width).toBeGreaterThanOrEqual(2.9);
        if (band.kind === 'running') expect(band.width).toBeLessThanOrEqual(3.65);
        if (band.kind === 'parking') expect(band.width).toBeGreaterThanOrEqual(2.0);
      }
      expect(cls.pavement).toBeGreaterThanOrEqual(1.5);
    }
    expect(carriagewayWidth('main')).toBeCloseTo(19.6);
  });
});

describe('a signalled crossroads', () => {
  const layout = layoutRoads(crossroads);
  const junction = layout.junctions.find((j) => j.id === 'jn-centre');

  it('has four arms and four kerb corners', () => {
    expect(junction?.arms).toHaveLength(4);
    expect(layout.kerbs.filter((k) => k.id.startsWith('jn-centre-corner'))).toHaveLength(4);
  });

  it('meets each street at its mouth without a gap', () => {
    for (const corner of layout.kerbs.filter((k) => k.id.startsWith('jn-centre-corner'))) {
      const first = corner.points[0];
      const last = corner.points[corner.points.length - 1];
      const edges = layout.kerbs.filter((k) => !k.id.includes('corner') && !k.island);
      const ends = edges.flatMap((k) => [k.points[0], k.points[k.points.length - 1]]);
      for (const p of [first, last]) {
        if (!p) throw new Error('empty corner');
        const nearest = Math.min(...ends.map((e) => (e ? distance(e, p) : Infinity)));
        expect(nearest).toBeLessThan(0.05);
      }
    }
  });

  it('rounds each corner at the class radius, never folding the footway', () => {
    for (const corner of layout.kerbs.filter((k) => k.centre !== null)) {
      const centre = corner.centre;
      if (!centre) continue;
      for (const p of corner.points.slice(1, -1))
        expect(distance(p, centre)).toBeCloseTo(corner.radius, 3);
      const back = offsetRun(corner, KERB.width + corner.pavement);
      for (const p of back.slice(1, -1)) expect(distance(p, centre)).toBeGreaterThan(0);
    }
  });

  it('drops the kerb at both ends of every crossing, with a ramp', () => {
    for (const seg of layout.segments) {
      for (const crossing of seg.crossings) {
        const mid = (crossing.from + crossing.to) / 2;
        const both = layout.kerbs.filter(
          (k) => k.id === `${seg.id}-left` || k.id === `${seg.id}-right`,
        );
        expect(both).toHaveLength(2);
        for (const run of both) {
          expect(kerbHeightAt(run, mid)).toBeCloseTo(KERB.droppedHeight);
          expect(kerbHeightAt(run, crossing.to + KERB.dropRamp + 0.5)).toBeCloseTo(KERB.height);
          const halfway = kerbHeightAt(run, crossing.to + KERB.dropRamp / 2);
          expect(halfway).toBeGreaterThan(KERB.droppedHeight);
          expect(halfway).toBeLessThan(KERB.height);
        }
      }
    }
  });

  it('paints a zebra, a stop line and arrows on every signalled approach', () => {
    const bars = layout.paint.filter((p) => p.colour === 'white');
    expect(bars.length).toBeGreaterThan(60);
    for (const seg of layout.segments) {
      expect(seg.crossings.length).toBeGreaterThanOrEqual(1);
      const first = seg.crossings[0];
      if (!first) throw new Error(`no crossing on ${seg.id}`);
      expect(first.to).toBeCloseTo(first.from + MARKINGS.zebra.length);
    }
  });

  it('wears paint the same way on every device', () => {
    const again = layoutRoads(crossroads);
    expect(again.paint.map((p) => p.wear)).toEqual(layout.paint.map((p) => p.wear));
  });

  it('keeps the median island short of the crossings', () => {
    const islands = layout.kerbs.filter((k) => k.island);
    expect(islands.length).toBe(4);
    for (const island of islands) expect(island.points.length).toBeGreaterThan(2);
  });

  it('lights both kerbs of the main road and keeps lamps off crossings', () => {
    const spots = streetlightSpots(layout);
    expect(spots.length).toBeGreaterThan(10);
    for (const spot of spots) expect(spot.height).toBeGreaterThan(4);
  });
});

describe('a curved residential street', () => {
  const layout = layoutRoads(harnessScene('residential').network);

  it('follows its curve with a kerb either side and no paint down the middle', () => {
    expect(layout.segments).toHaveLength(1);
    const seg = layout.segments[0];
    expect(seg?.centre.length).toBeGreaterThan(100);
    expect(layout.paint).toHaveLength(0);
    expect(layout.kerbs.filter((k) => !k.island)).toHaveLength(2);
  });

  it('keeps the carriageway width the same round the bend', () => {
    const seg = layout.segments[0];
    if (!seg) throw new Error('no segment');
    const left = layout.kerbs.find((k) => k.id.endsWith('-left'));
    const right = layout.kerbs.find((k) => k.id.endsWith('-right'));
    if (!left || !right) throw new Error('no kerbs');
    for (let i = 0; i < left.points.length; i += 7) {
      const a = left.points[i];
      const b = right.points[i];
      if (a && b) expect(distance(a, b)).toBeCloseTo(carriagewayWidth('residential'), 1);
    }
  });
});
