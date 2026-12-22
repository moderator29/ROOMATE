import { describe, expect, it } from 'vitest';
import { STREET_KIT } from '@roomate/content';
import { bareTree } from './streetTree.ts';

const count = (g: ReturnType<typeof bareTree>['bark']): number =>
  g.getAttribute('position').count / 3;

describe('a street tree in winter', () => {
  const near = bareTree('near');
  const far = bareTree('far');

  it('stands on the pavement and fills the space its leaves had', () => {
    for (const { bark } of [near, far]) {
      bark.computeBoundingBox();
      const box = bark.boundingBox;
      expect(box?.min.y).toBeGreaterThan(-0.01);
      expect(box?.max.y).toBeGreaterThan(STREET_KIT.tree.crownHeight);
      expect(box?.max.y).toBeLessThan(STREET_KIT.tree.crownHeight + STREET_KIT.tree.crown + 0.5);
      expect((box?.max.x ?? 0) - (box?.min.x ?? 0)).toBeGreaterThan(1.6);
      expect((box?.max.x ?? 0) - (box?.min.x ?? 0)).toBeLessThan(STREET_KIT.tree.crown * 2.4);
    }
  });

  it('has twigs, not a ball: many branches near, few far', () => {
    expect(count(near.bark)).toBeGreaterThan(600);
    expect(count(near.bark) + count(near.snow)).toBeLessThan(3200);
    expect(count(far.bark) + count(far.snow)).toBeLessThan(500);
  });

  it('keeps clear of heads: nothing but the trunk below two metres', () => {
    const at = near.bark.getAttribute('position');
    for (let i = 0; i < at.count; i += 1)
      if (at.getY(i) < 2) expect(Math.hypot(at.getX(i), at.getZ(i))).toBeLessThan(0.2);
  });
});
