import { describe, expect, it } from 'vitest';
import { CROWD } from '@roomate/content';
import { stations, streetAt } from './streetPeople.testkit.ts';

const counters = stations.filter(({ id, line }) => line !== undefined || id.startsWith('stall-'));
const room = CROWD.spacing.playerClearMetres;

describe('at a counter on the pavement', () => {
  it('has a counter to ask about at every shop and stall that serves outside', () => {
    expect(counters.length).toBeGreaterThanOrEqual(9);
  });

  it.each(counters.map((counter) => [counter.id, counter] as const))(
    'leaves whoever is served at %s a place of his own, with others waiting behind',
    (id, { x, z }) => {
      const people = streetAt(13, { x, z }, 10, [{ x, z, room }]);
      const near = people
        .filter((p) => !p.id.startsWith('keeper-') && p.speed === 0)
        .map((p) => ({ who: `${p.id} ${p.activity}`, away: Math.hypot(p.x - x, p.z - z) }))
        .sort((a, b) => a.away - b.away);
      expect(near.filter(({ away }) => away < room - 0.02)).toEqual([]);
      /* The hall's stalls have the crowd's own shoppers, who come and go. */
      if (id.startsWith('door-')) expect(near.some(({ away }) => away < 3)).toBe(true);
    },
    30_000,
  );
});
