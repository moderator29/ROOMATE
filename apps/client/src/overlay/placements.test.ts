import { beforeEach, describe, expect, it } from 'vitest';
import {
  beginPlacementFrame,
  clearPlacement,
  publishPlacement,
  readPlacement,
  resetPlacements,
} from './placements.ts';

describe('placements', () => {
  beforeEach(() => {
    resetPlacements();
  });

  it('hands back what the projector published this frame', () => {
    beginPlacementFrame();
    publishPlacement('plate-boss', 120.5, 44, false);
    expect(readPlacement('plate-boss')).toMatchObject({ x: 120.5, y: 44, hidden: false });
  });

  it('refuses a placement that was not written this frame', () => {
    beginPlacementFrame();
    publishPlacement('plate-boss', 10, 10, false);
    beginPlacementFrame();
    // The projector ran again and did not publish this one: it has gone.
    expect(readPlacement('plate-boss')).toBeNull();
  });

  it('knows nothing about an id nobody published', () => {
    beginPlacementFrame();
    expect(readPlacement('plate-nobody')).toBeNull();
  });

  it('forgets an id that is cleared', () => {
    beginPlacementFrame();
    publishPlacement('plate-boss', 1, 2, false);
    clearPlacement('plate-boss');
    expect(readPlacement('plate-boss')).toBeNull();
  });

  it('reuses one record per id, so a frame allocates nothing', () => {
    beginPlacementFrame();
    publishPlacement('plate-boss', 1, 2, false);
    const first = readPlacement('plate-boss');
    beginPlacementFrame();
    publishPlacement('plate-boss', 3, 4, true);
    expect(readPlacement('plate-boss')).toBe(first);
    expect(first).toMatchObject({ x: 3, y: 4, hidden: true });
  });
});
