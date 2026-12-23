/**
 * A household that is already at something when the player first sees it.
 *
 * The flat's clock does not run behind the loading door, so its three stood
 * where they were put and all began on something in the first two seconds he
 * looked at them, a mark opening on the floor under each (23 December). Here
 * they live a while ahead of the clock instead, out of his sight, until
 * everybody is in the middle of a job; then their own times are turned back
 * to his. What they say and wear out meanwhile never happened.
 */

import { AI } from '@roomate/content';
import { hoursBetween, tickClock, type SimClock } from '../clock/clock.js';
import { stepAgents, type AgentsState, type AgentsStepInput } from './agents.js';

type Home = Omit<AgentsStepInput, 'clock' | 'previousClock' | 'dtSeconds' | 'dtMinutes'>;

export interface GettingOn {
  readonly agents: AgentsState;
  /** How far ahead of his clock they have lived. */
  readonly clock: SimClock;
}

/** Whether everybody is in the middle of a job that will last until he has looked round. */
export function allBusy({ agents }: AgentsState): boolean {
  return agents.every(
    ({ activity, verb, remainingMinutes }) =>
      activity === 'using' && verb !== null && remainingMinutes >= AI.gettingOn.leftMinutes,
  );
}

/** One step ahead of his clock. */
export function getOn({ agents, clock }: GettingOn, home: Home): GettingOn {
  const { stepSeconds } = AI.gettingOn;
  const next = tickClock(clock, stepSeconds);
  const { state } = stepAgents(agents, {
    ...home,
    clock: next,
    previousClock: clock,
    dtSeconds: stepSeconds,
    dtMinutes: hoursBetween(clock, next) * 60,
  });
  return { agents: state, clock: next };
}

/** Back to his clock: when each next makes up his mind, or tries a thing again, counts from now. */
export function turnedBack({ agents, clock }: GettingOn, his: SimClock): AgentsState {
  const ahead = hoursBetween(his, clock) * 60;
  return {
    ...agents,
    agents: agents.agents.map((agent) => ({
      ...agent,
      nextDecisionMinute: agent.nextDecisionMinute - ahead,
      blocked: agent.blocked.map((one) => ({ ...one, untilMinute: one.untilMinute - ahead })),
    })),
  };
}
