/**
 * Nosy's context, built only from what the player's privacy switches allow
 * (`docs/design/COPILOT.md` §8).
 *
 * Pure: the hook in `useNosyContext.ts` reads the stores and hands their
 * values in here, so the rule "a switch that is off shares nothing" is a
 * function a test can call.
 */

import type { CopilotContext, HouseholdState, SimClock, WorkStanding } from '@roomate/sim';

export interface NosySharing {
  readonly where: boolean;
  readonly money: boolean;
  readonly work: boolean;
}

export interface NosyFacts {
  readonly clock: SimClock;
  readonly placeId: string;
  readonly household: Pick<HouseholdState, 'balance' | 'rentPaidThroughDay'>;
  readonly work: WorkStanding;
}

export function buildContext(facts: NosyFacts, sharing: NosySharing): CopilotContext {
  return {
    clock: { day: facts.clock.day, minuteOfDay: facts.clock.minuteOfDay },
    ...(sharing.where ? { placeId: facts.placeId } : {}),
    ...(sharing.money
      ? {
          money: {
            balanceMinor: facts.household.balance,
            rentPaidThroughDay: facts.household.rentPaidThroughDay,
          },
        }
      : {}),
    ...(sharing.work
      ? {
          work: {
            papers: facts.work.papers,
            level: facts.work.level,
            doneToday: facts.work.doneToday,
            shiftsToday: facts.work.shiftsToday,
            oddToday: facts.work.oddToday,
          },
        }
      : {}),
  };
}
