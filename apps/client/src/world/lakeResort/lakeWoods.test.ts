import { describe, expect, it } from 'vitest';
import { LAKE_RESORT_LAND } from '@roomate/content';
import { buildLand, buriedM } from '../districts/Landforms.tsx';
import { WOODS } from './LakeResort.tsx';

describe('the woods round Stillwater', () => {
  it('stand thick on the slopes that show, and cost a third of what they did', () => {
    const { ground, crowns } = buildLand(LAKE_RESORT_LAND, WOODS);
    /* Seven triangles a conifer. They were 12,886 of fourteen, over 22,986 of ground. */
    const cost = (ground.index?.count ?? 0) / 3 + crowns.length * 7;
    expect(crowns.length).toBeGreaterThan(4000);
    expect(cost).toBeLessThan(70_000);
  });

  it('leave no gap: nothing was left out that somebody on the grounds could see', () => {
    const planted = new Set(
      buildLand(LAKE_RESORT_LAND, WOODS).crowns.map((m) => m.elements.join()),
    );
    let missed = 0;
    for (const spec of LAKE_RESORT_LAND) {
      for (const m of buildLand([spec], { ...WOODS, eyes: undefined }).crowns) {
        if (planted.has(m.elements.join())) continue;
        const [x, y, z] = [m.elements[12], m.elements[13], m.elements[14]];
        for (const ex of [-120, -65, -10, 45, 95])
          for (const ez of [-35, 5, 40])
            if (buriedM(spec, [ex, 7, ez], [x, y, z]) <= 0) missed += 1;
      }
    }
    expect(missed).toBe(0);
  });
});
