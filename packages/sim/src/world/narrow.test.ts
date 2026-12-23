import { describe, expect, it } from 'vitest';
import { INTERIORS, WAYS, type InteriorObjectDef } from '@roomate/content';

/**
 * Places narrower than `WAYS.besideLowM` that somebody has looked at and let
 * stand, with the metres they have today. This list may only shrink: none may
 * grow narrower, and one that is wide enough must be taken out.
 */
const LET_STAND: readonly (readonly [home: string, a: string, b: string, metres: number])[] = [
  /* The television's front: nobody has to walk it, and the way round is 1.26 m. */
  ['flat-3b', 'coffee-table', 'tv-stand', 0.675],
  ['flat-3b', 'pouf-blue-living', 'tv-stand', 0.675],
  ['flat-3b', 'coffee-table', 'sofa', 0.75],
  ['flat-3b', 'pouf-blue-living', 'sofa', 0.85],
];

/** Between two pieces standing square to the room. */
function between(a: InteriorObjectDef, b: InteriorObjectDef): number {
  const half = ({ rotation, width, depth }: InteriorObjectDef): readonly [number, number] =>
    Math.round(rotation / 90) % 2 === 0 ? [width / 2, depth / 2] : [depth / 2, width / 2];
  const [[aw, ad], [bw, bd]] = [half(a), half(b)];
  return Math.hypot(
    Math.max(Math.abs(a.x - b.x) - aw - bw, 0),
    Math.max(Math.abs(a.z - b.z) - ad - bd, 0),
  );
}

describe('the narrow places that were let stand', () => {
  it.each(LET_STAND)('%s: %s and %s keep %s m', (home, a, b, metres) => {
    const objects = Object.values(INTERIORS).find(({ id }) => id === home)?.objects ?? [];
    const [one, other] = [a, b].map((id) => objects.find((object) => object.id === id));
    if (one === undefined || other === undefined) throw new Error(`${home} has no ${a} or ${b}`);
    const wide = between(one, other);
    expect(wide).toBeGreaterThanOrEqual(metres - 1e-6);
    expect(wide).toBeLessThan(WAYS.besideLowM);
  });
});
