import { describe, expect, it } from 'vitest';
import { COAST_DETAIL, COAST_TOWN_LAND } from '@roomate/content';
import { buildLand } from '../districts/Landforms.tsx';
import { coastWoods } from './CoastPlace.tsx';

describe('the hills round Gull Point', () => {
  it.each(['low', 'mid', 'high'] as const)(
    'cost a fifth of what their boulders alone did, at %s',
    (tier) => {
      const { ground, crowns, boulders } = buildLand(
        COAST_TOWN_LAND,
        coastWoods(COAST_DETAIL[tier]),
      );
      /* Twenty triangles each. 2,731 boulders of eighty were 218,000. */
      const cost = (ground.index?.count ?? 0) / 3 + (crowns.length + boulders.length) * 20;
      expect(boulders.length).toBeGreaterThan(400);
      expect(cost).toBeLessThan(90_000);
    },
  );
});
