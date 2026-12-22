import { describe, expect, it } from 'vitest';
import { PLAYABLE_CHARACTERS } from './characters.js';
import { STAGE_ARRIVALS, arrivalOf, beatAt } from './stageArrival.js';

describe('how each raccoon arrives in the hall', () => {
  it('gives everybody in the tray a box of his own, no two alike', () => {
    for (const { id } of PLAYABLE_CHARACTERS) expect(STAGE_ARRIVALS[id], id).toBeDefined();
    const boxes = PLAYABLE_CHARACTERS.map(({ id }) => arrivalOf(id).boxSays.join(' '));
    expect(new Set(boxes).size).toBe(PLAYABLE_CHARACTERS.length);
  });

  it('writes nothing on a box too long to read at the size it is drawn', () => {
    for (const { id } of PLAYABLE_CHARACTERS) {
      for (const line of arrivalOf(id).boxSays) expect(line.length, line).toBeLessThanOrEqual(10);
    }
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
