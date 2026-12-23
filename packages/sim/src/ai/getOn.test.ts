import { describe, expect, it } from 'vitest';
import { AI, CHARACTERS, FLAT_3B, FLAT_START } from '@roomate/content';
import { createClock, hoursBetween } from '../clock/clock.js';
import { createRng, seedFromString } from '../core/rng.js';
import { buildObstacles } from '../world/obstacles.js';
import { createHousehold } from '../economy/household.js';
import { createAgents } from './agents.js';
import { allBusy, getOn, turnedBack, type GettingOn } from './getOn.js';

const home = {
  household: createHousehold(),
  obstacles: buildObstacles(FLAT_3B),
  apartment: FLAT_3B,
  player: { id: 'local', x: FLAT_START.x, z: FLAT_START.z },
};
const HIS = { ...createClock(), minuteOfDay: 900 };

/** Lives on until everybody is at something, or the time they are given is up. */
function lived(seed: number): GettingOn {
  const who = CHARACTERS[seed % 3]?.id;
  let now: GettingOn = {
    agents: createAgents(FLAT_3B, createRng(seedFromString(`on-${String(seed)}`)), who),
    clock: HIS,
  };
  const minutes = (): number => hoursBetween(HIS, now.clock) * 60;
  while (!allBusy(now.agents) && minutes() < AI.gettingOn.mostMinutes) now = getOn(now, home);
  return now;
}

describe('a household getting on with its day before he looks', () => {
  it('starts with nobody at anything', () => {
    expect(allBusy(createAgents(FLAT_3B, createRng(1)))).toBe(false);
  });

  it('is in the middle of something, nearly always, in the time it is given', () => {
    const days = Array.from({ length: 20 }, (_, seed) => lived(seed));
    const busy = days.filter(({ agents }) => allBusy(agents));
    expect(busy.length).toBeGreaterThanOrEqual(16);
  });

  it('makes up its mind next by his clock and not by its own', () => {
    const now = lived(1);
    const ahead = hoursBetween(HIS, now.clock) * 60;
    expect(ahead).toBeGreaterThan(0);
    const back = turnedBack(now, HIS);
    back.agents.forEach((agent, i) => {
      const was = now.agents.agents[i];
      expect(agent.nextDecisionMinute).toBeCloseTo((was?.nextDecisionMinute ?? 0) - ahead);
      expect({ ...agent, nextDecisionMinute: 0 }).toEqual({ ...was, nextDecisionMinute: 0 });
    });
  });
});
