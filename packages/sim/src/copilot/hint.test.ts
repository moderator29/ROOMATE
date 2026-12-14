import { describe, expect, it } from 'vitest';
import { COPILOT_TUNING } from '@roomate/content';
import { EMPTY_HINT_LEDGER, hintNow, recordHint, type HintMoment } from './hint.js';

const MOMENT: HintMoment = {
  clock: { day: 3, minuteOfDay: 600 },
  hintsOn: true,
  stillSeconds: COPILOT_TUNING.hintAfterStillSeconds,
  busy: false,
  pressing: ['rent', 'jobsNow'],
};

describe('the quiet hint', () => {
  it('offers the most pressing hint when the player is still and nothing else is up', () => {
    expect(hintNow(MOMENT, EMPTY_HINT_LEDGER)).toBe('rent');
  });

  it('never interrupts: switched off, busy, moving, or nothing pressing', () => {
    expect(hintNow({ ...MOMENT, hintsOn: false }, EMPTY_HINT_LEDGER)).toBeNull();
    expect(hintNow({ ...MOMENT, busy: true }, EMPTY_HINT_LEDGER)).toBeNull();
    expect(hintNow({ ...MOMENT, stillSeconds: 3 }, EMPTY_HINT_LEDGER)).toBeNull();
    expect(hintNow({ ...MOMENT, pressing: [] }, EMPTY_HINT_LEDGER)).toBeNull();
  });

  it('waits the gap between hints, and never repeats one the same day', () => {
    const after = recordHint(EMPTY_HINT_LEDGER, 'rent', MOMENT.clock);
    expect(hintNow(MOMENT, after)).toBeNull();
    const later = {
      ...MOMENT,
      clock: { day: 3, minuteOfDay: 600 + COPILOT_TUNING.hintGapSimMinutes },
    };
    expect(hintNow(later, after)).toBe('jobsNow');
    const both = recordHint(after, 'jobsNow', later.clock);
    expect(hintNow({ ...later, clock: { day: 3, minuteOfDay: 900 } }, both)).toBeNull();
    expect(hintNow({ ...later, clock: { day: 4, minuteOfDay: 600 } }, both)).toBe('rent');
  });
});
