import { describe, expect, it } from 'vitest';
import { LANDMARK_WORDS, RIVERSIDE_DISTRICTS } from '@roomate/content';
import { AT_REST, type V3 } from './build.ts';
import { MODELS } from './models.ts';

const POINTS: readonly V3[] = [
  [3, 26, 1],
  [12, 42, 7],
  [-7, 14, 17],
];
const moved = (id: string, group: number, moment: { seconds: number; tapped: number | null }) => {
  const pose = MODELS[id]?.().moving?.[group]?.pose(moment);
  return pose === undefined || pose === null ? null : POINTS.map(pose);
};

describe('the landmarks', () => {
  it('each have a word, short enough for a small phone', () => {
    for (const id of Object.keys(MODELS)) {
      expect(LANDMARK_WORDS[id], id).toBeDefined();
      expect(LANDMARK_WORDS[id]?.length ?? 0, id).toBeLessThanOrEqual(26);
    }
    for (const { id } of RIVERSIDE_DISTRICTS) expect(Object.keys(MODELS)).toContain(id);
  });

  it('move only where something would: the washing, the boat, the duck and one chip', () => {
    const moving = Object.keys(MODELS).filter((id) => MODELS[id]?.().moving !== undefined);
    expect(moving.sort()).toEqual(['glasswharf', 'old-lanes', 'the-green', 'waterfront']);
  });

  it('rock the boat and blow the washing by themselves; the duck waits to be asked', () => {
    const later = { seconds: 1.3, tapped: null };
    expect(moved('glasswharf', 0, later)).not.toEqual(moved('glasswharf', 0, AT_REST));
    expect(moved('old-lanes', 0, later)).not.toEqual(moved('old-lanes', 0, AT_REST));
    expect(moved('the-green', 0, later)).toEqual(POINTS);
    expect(moved('the-green', 0, { seconds: 1.3, tapped: 0.2 })).not.toEqual(POINTS);
    expect(moved('the-green', 0, { seconds: 3, tapped: 1.5 })).toEqual(POINTS);
  });

  it('drop a chip when the gull is tapped, and have it back a moment later', () => {
    expect(moved('waterfront', 0, AT_REST)).toBeNull();
    expect(moved('waterfront', 0, { seconds: 1, tapped: 0.4 })).not.toBeNull();
    expect(moved('waterfront', 0, { seconds: 4, tapped: 3 })).toBeNull();
  });
});
