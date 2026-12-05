import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLAT_3B, CLOCK, GOAL_LABEL } from '@roomate/content';
import { createRng } from '../../../../packages/sim/src/core/rng.js';
import { createClock, tickClock, formatClock } from '../../../../packages/sim/src/clock/clock.js';
import { createHousehold } from '../../../../packages/sim/src/economy/household.js';
import { buildObstacles } from '../../../../packages/sim/src/world/obstacles.js';
import { createAgents, stepAgents, addMess } from '../../../../packages/sim/src/ai/agents.js';

describe('probe', () => {
  it('runs a day', () => {
    const obstacles = buildObstacles(FLAT_3B);
    let state = createAgents(FLAT_3B, createRng(42));
    let household = createHousehold();
    let clock = createClock(1, 6);
    const dtSeconds = CLOCK.secondsPerSimHour / 60; // one sim minute a step
    const log: string[] = [];
    state = addMess(state, { objectId: 'sink', byId: 'local', day: 1 });
    for (let i = 0; i < 60 * 24; i += 1) {
      const previous = clock;
      clock = tickClock(clock, dtSeconds);
      const out = stepAgents(state, {
        clock,
        previousClock: previous,
        household,
        obstacles,
        apartment: FLAT_3B,
        player: { id: 'local', x: 6, z: 2 },
        dtSeconds,
        dtMinutes: 1,
      });
      state = out.state;
      household = out.household;
      for (const s of out.speech) log.push(`${formatClock(clock)} ${s.agentId}: ${s.text}`);
      if (i % 30 === 0)
        log.push(
          `${formatClock(clock)} -- ` +
            state.agents
              .map(
                (a) =>
                  `${a.id}:${a.goal ? GOAL_LABEL[a.goal] : '—'}/${a.activity}>${a.targetObjectId ?? '-'}@${a.mover.x.toFixed(1)},${a.mover.z.toFixed(1)}p${a.path.length}w${a.walkedMinutes}`,
              )
              .join(' | '),
        );
    }
    log.push(JSON.stringify({ household, messes: state.messes }));
    writeFileSync('/tmp/claude-0/s/217948030070/scratchpad/house.log', log.join('\n'));
    expect(true).toBe(true);
  });
});
