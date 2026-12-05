import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLAT_3B, getRoommate } from '@roomate/content';
import { createClock } from '../clock/clock.js';
import { createHousehold } from '../economy/household.js';
import { createRng } from '../core/rng.js';
import { createAgents } from './agents.js';
import { scoreGoals, targetFor } from './decide.js';
import { NO_RESERVATIONS } from './reservations.js';

describe('probe', () => {
  it('scores tidy with a mess present', () => {
    const agent = createAgents(FLAT_3B, createRng(1)).agents.find((a) => a.id === 'billpayer')!;
    const world = {
      apartment: FLAT_3B,
      clock: createClock(1, 9),
      household: createHousehold(),
      messes: [{ objectId: 'sink', byId: 'local', day: 1 }],
      occupants: [],
    };
    const t = targetFor(agent, 'tidy', world, NO_RESERVATIONS, 'bed-b');
    const scored = scoreGoals(getRoommate('billpayer'), agent, world, NO_RESERVATIONS);
    writeFileSync(
      '/tmp/claude-0/s/217948030070/scratchpad/probe4.txt',
      'target ' + JSON.stringify(t) + '\nscored ' + JSON.stringify(scored.slice(0, 4)),
    );
    expect(true).toBe(true);
  });
});
