import { describe, expect, it } from 'vitest';
import { FURNITURE_LINE } from '@roomate/content';
import { p2 } from './geometry2d.ts';
import { furnitureSlots, keepClearZones } from './furniture.ts';
import { harnessScene, type RoadView } from './harness/scenes.ts';
import { layoutRoads } from './layout.ts';
import { streetlightSpots } from './streetlights.ts';

const views: readonly RoadView[] = ['junction', 'crossing', 'residential', 'estate'];

describe('the furniture line', () => {
  for (const view of views) {
    const layout = layoutRoads(harnessScene(view).network);
    const doors = [p2(-12, 40), p2(14, -60)];

    it(`${view}: nothing stands in a keep-clear zone`, () => {
      const zones = keepClearZones(layout, doors);
      for (const slot of furnitureSlots(layout, doors)) {
        const hit = zones.find(
          (z) =>
            z.segmentId === slot.segmentId &&
            (z.side === 'both' || z.side === slot.side) &&
            slot.along >= z.from &&
            slot.along <= z.to,
        );
        expect(hit, `${slot.id} in a ${hit?.why} zone`).toBeUndefined();
      }
    });

    it(`${view}: slots keep one even rhythm, matched across the road`, () => {
      const slots = furnitureSlots(layout, doors);
      for (const slot of slots) {
        const rhythm = FURNITURE_LINE.rhythm[slot.classId];
        expect(slot.along).toBeCloseTo(rhythm / 2 + slot.index * rhythm, 6);
      }
    });
  }

  it('clears every crossing, its dropped kerbs and a margin', () => {
    const layout = layoutRoads(harnessScene('junction').network);
    const slots = furnitureSlots(layout);
    for (const seg of layout.segments) {
      for (const c of seg.crossings) {
        const near = slots.filter(
          (s) => s.segmentId === seg.id && s.along > c.from - 2 && s.along < c.to + 2,
        );
        expect(near).toHaveLength(0);
      }
    }
  });

  it('keeps a door clear when a building hands one in', () => {
    const layout = layoutRoads(harnessScene('crossing').network);
    const before = furnitureSlots(layout).filter(
      (s) => s.side === 'left' && Math.abs(s.along - 66) < 1,
    );
    expect(before.length).toBeGreaterThan(0);
    const slot = before[0];
    if (!slot) throw new Error('no slot');
    const after = furnitureSlots(layout, [slot.at]).filter((s) => s.id === slot.id);
    expect(after).toHaveLength(0);
  });

  it('puts lamps only in lamp slots, and lights every stretch', () => {
    const layout = layoutRoads(harnessScene('junction').network);
    const slots = furnitureSlots(layout);
    for (const lamp of streetlightSpots(layout)) {
      const slot = slots.find((s) => `${s.id}-lamp` === lamp.id);
      expect(slot?.kind).toBe('lamp');
    }
    for (const seg of layout.segments) {
      expect(slots.some((s) => s.segmentId === seg.id && s.kind === 'lamp')).toBe(true);
    }
  });
});
