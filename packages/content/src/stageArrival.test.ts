import { describe, expect, it } from 'vitest';
import { PLAYABLE_CHARACTERS } from './characters.js';
import { STAGE_ARRIVALS, arrivalOf, beatAt } from './stageArrival.js';

describe('how each raccoon arrives in the hall', () => {
  it('gives the four the tray opens on an arrival of their own', () => {
    const first = PLAYABLE_CHARACTERS.slice(0, 4).map((one) => one.id);
    for (const id of first) expect(STAGE_ARRIVALS[id], id).toBeDefined();
    const boxes = first.map((id) => arrivalOf(id).boxSays.join(' '));
    expect(new Set(boxes).size).toBe(4);
  });

  it('gives everybody one, with beats that follow each other and finish', () => {
    for (const { id } of PLAYABLE_CHARACTERS) {
      const { beats, boxSays } = arrivalOf(id);
      expect(boxSays.length, id).toBeGreaterThan(0);
      expect(boxSays.length, id).toBeLessThanOrEqual(2);
      let free = 0;
      for (const beat of beats) {
        expect(beat.at, `${id}: two beats at once`).toBeGreaterThanOrEqual(free - 1e-9);
        free = beat.at + beat.for;
      }
      expect(free, `${id} never settles`).toBeLessThanOrEqual(4);
      expect(beatAt(arrivalOf(id), 10)).toBeNull();
    }
  });
});
