import { describe, expect, it } from 'vitest';
import { FORKYARD_CROWD } from '@roomate/content';
import { placeVisitors } from './crowdPlan.ts';
import { seatedFrame } from './visitorSeat.ts';

describe('a visitor on a food hall chair', () => {
  it('is sat by the chair itself: its front edge ahead of him, its back behind', () => {
    const { objects } = FORKYARD_CROWD.interior;
    const chairs = placeVisitors(FORKYARD_CROWD).flatMap((place) =>
      place.kind === 'seat' && place.anchor.pose === 'sit' ? [place] : [],
    );
    expect(chairs.length).toBeGreaterThan(3);
    for (const place of chairs) {
      const frame = seatedFrame(place, objects);
      expect(frame.on).toBe(place.objectId);
      expect(frame.front, place.objectId).toBeGreaterThan(0);
      expect(frame.back, place.objectId).toBeGreaterThan(0);
    }
  });
});
