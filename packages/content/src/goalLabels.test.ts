/**
 * Every label a nameplate can show has to fit the plate.
 *
 * The plate clips with an ellipsis, so a label that outgrows it does not
 * break anything — it just quietly reads "Hanging abo..." over a raccoon's
 * head, which is how the last one survived into the proof shots. The width
 * lives in `Nameplate.module.css` as `14ch`; CSS cannot read this file, so
 * this test guards the other side of that pair.
 */

import { describe, expect, it } from 'vitest';
import { GOAL_LABEL } from './roommates.js';

/** `max-width: 14ch` on `.doing` in apps/client/src/ui/Nameplate.module.css. */
const PLATE_CHARS = 14;

describe('what a roommate is doing', () => {
  it('always fits the nameplate', () => {
    const tooLong = Object.entries(GOAL_LABEL).filter(([, label]) => label.length > PLATE_CHARS);
    expect(tooLong, `these would be clipped on the plate: ${JSON.stringify(tooLong)}`).toEqual([]);
  });

  it('says something for every goal', () => {
    for (const [goal, label] of Object.entries(GOAL_LABEL)) {
      expect(label.trim().length, `${goal} has no label`).toBeGreaterThan(0);
    }
  });
});
