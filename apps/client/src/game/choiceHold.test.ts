import { describe, expect, it } from 'vitest';
import { NO_CHOICE_HOLD, stepChoiceHold, type ChoiceHold } from './choiceHold.ts';

const READ = 20_000;

describe('the flat holds while a choice is read', () => {
  it('leaves the full wait on the sheet after a long setup', () => {
    let hold: ChoiceHold = NO_CHOICE_HOLD;
    /* Three setup lines and the catch cam: about nine seconds before the sheet. */
    for (const t of [0, 3000, 6000, 9000]) {
      const step = stepChoiceHold(hold, true, false, t, READ);
      expect(step.held).toBe(true);
      hold = step.hold;
    }
    expect(stepChoiceHold(hold, true, true, 9500, READ).held).toBe(true);
    hold = stepChoiceHold(hold, true, true, 9500, READ).hold;
    expect(stepChoiceHold(hold, true, true, 9500 + READ - 1, READ).held).toBe(true);
    expect(stepChoiceHold(hold, true, true, 9500 + READ, READ).held).toBe(false);
  });

  it('never holds for ever when the sheet does not show, and lets go once answered', () => {
    const seen = stepChoiceHold(NO_CHOICE_HOLD, true, false, 0, READ).hold;
    expect(stepChoiceHold(seen, true, false, READ, READ).held).toBe(false);
    expect(stepChoiceHold(seen, false, false, 100, READ)).toEqual({
      hold: NO_CHOICE_HOLD,
      held: false,
    });
  });
});
