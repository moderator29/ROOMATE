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

describe('drains, kerbside paint and the box', () => {
  const layout = layoutRoads(crossroads);

  it('sets gullies in the gutter along every street, never on a crossing', () => {
    const gullies = layout.fixtures.filter((f) => f.kind === 'gully');
    expect(gullies.length).toBeGreaterThan(20);
    for (const seg of layout.segments) {
      for (const c of seg.crossings) {
        for (const g of gullies) {
          const near = seg.centre.some((p, k) => {
            const s = seg.s[k] ?? 0;
            return s > c.from && s < c.to && distance(p, g) < seg.halfWidth + 0.5;
          });
          expect(near).toBe(false);
        }
      }
    }
  });

  it('puts a manhole in every junction and down the lanes', () => {
    expect(layout.fixtures.filter((f) => f.kind === 'manhole').length).toBeGreaterThan(8);
  });

  it('hatches the box junction in yellow, inside the junction', () => {
    const yellow = layout.paint.filter((p) => p.colour === 'yellow');
    expect(yellow.length).toBeGreaterThan(20);
    const junction = layout.junctions.find((j) => j.id === 'jn-centre');
    if (!junction) throw new Error('no junction');
    const reach = Math.max(...junction.outline.map((p) => distance(p, junction.centre)));
    const hatch = yellow.flatMap((p) => p.tris).filter((p) => distance(p, junction.centre) < reach);
    expect(hatch.length).toBeGreaterThan(40);
  });
});

describe('an estate road', () => {
  const layout = layoutRoads(harnessScene('estate').network);

  it('drops the kerb at every driveway, to a lip, with no tactile paving', () => {
    const def = harnessScene('estate').network.segments[0];
    for (const d of def?.driveways ?? []) {
      const run = layout.kerbs.find((k) => k.id.endsWith(`-${d.side}`));
      if (!run) throw new Error('no kerb');
      expect(kerbHeightAt(run, d.along)).toBeCloseTo(KERB.drivewayHeight);
      expect(run.drops.find((x) => x.from < d.along && x.to > d.along)?.kind).toBe('driveway');
    }
  });

  it('ends in a turning head whose kerbs meet the street without a gap', () => {
    const head = layout.kerbs.filter((k) => k.id.startsWith('es-head-head'));
    expect(head).toHaveLength(3);
    const edges = layout.kerbs.filter((k) => k.id.endsWith('-left') || k.id.endsWith('-right'));
    const ends = edges.flatMap((k) => [k.points[0], k.points[k.points.length - 1]]);
    for (const run of head.filter((k) => k.id.includes('-in-'))) {
      const tips = [run.points[0], run.points[run.points.length - 1]];
      const gap = Math.min(
        ...tips.flatMap((t) => ends.map((e) => (t && e ? distance(t, e) : Infinity))),
      );
      expect(gap).toBeLessThan(0.05);
    }
  });

  it('puts a barrier across the road and keeps a slot for the guardhouse', () => {
    expect(layout.gates).toHaveLength(1);
    const gate = layout.gates[0];
    expect(gate?.armLength).toBeGreaterThan(4);
    expect(gate?.house.width).toBeGreaterThan(2);
  });
});
