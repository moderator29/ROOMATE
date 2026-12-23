import { describe, expect, it } from 'vitest';
import { INTERIORS } from '@roomate/content';
import { gapsTooNarrow } from '@roomate/sim';
import { roomArea, wallsDrawn } from './indoors.ts';

describe('the plan of a room on the mini map', () => {
  it('draws no wall where there is only a gap too narrow to walk into', () => {
    const across: string[] = [];
    let gaps = 0;
    for (const place of Object.keys(INTERIORS)) {
      const area = roomArea(place);
      if (area === null) continue;
      const { boxes, solid = boxes } = area.solid;
      const shut = new Set(gapsTooNarrow(solid).map((gap) => JSON.stringify(gap)));
      gaps += shut.size;
      for (const wall of wallsDrawn(area)) if (shut.has(JSON.stringify(wall))) across.push(place);
    }
    expect(gaps).toBeGreaterThan(0);
    expect(across).toEqual([]);
  });
});
