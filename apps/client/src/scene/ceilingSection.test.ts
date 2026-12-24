import { describe, expect, it } from 'vitest';
import { FLAT_3B, GLASSHOUSE, TERN_HOUSE_12A } from '@roomate/content';
import { sectionedWalls } from './ceilingSection.ts';

const NONE: ReadonlySet<string> = new Set();

describe.each([FLAT_3B, TERN_HOUSE_12A, GLASSHOUSE])('the slab over the walls of $name', (home) => {
  it('is not drawn for a lens inside, which stands under the ceiling itself', () => {
    expect(sectionedWalls(home.walls, { inside: true, cut: NONE, styled: true })).toEqual([]);
  });

  it('is drawn over every standing wall for a lens above, and not over one cut away', () => {
    const above = sectionedWalls(home.walls, { inside: false, cut: NONE, styled: true });
    expect(above.length).toBe(home.walls.filter(({ kind }) => kind !== 'low').length);
    const first = above[0]?.id ?? '';
    const cut = sectionedWalls(home.walls, { inside: false, cut: new Set([first]), styled: true });
    expect(cut.map(({ id }) => id)).not.toContain(first);
    expect(cut.length).toBe(above.length - 1);
  });
});
