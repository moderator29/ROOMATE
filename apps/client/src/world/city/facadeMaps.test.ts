import { describe, expect, it } from 'vitest';
import { TOWER_FACADES, type TowerFacade } from '@roomate/content';
import { facadeMaterialAt, paintFacade } from './facadeMaps.ts';

const FAMILIES = Object.keys(TOWER_FACADES) as TowerFacade[];

describe('tower facades, painted in code', () => {
  it.each(FAMILIES)(
    '%s has glass in the middle of a bay and wall or frame at its edge',
    (family) => {
      const def = TOWER_FACADES[family];
      expect(facadeMaterialAt(def, 0.3, 0.6, 3.5)).toBe('glass');
      expect(facadeMaterialAt(def, 0.01, 0.6, 3.5)).not.toBe('glass');
    },
  );

  it('mirrors the sky in curtain glass and not in stone', () => {
    const size = 64;
    const curtain = paintFacade(TOWER_FACADES.curtain, 3.5, size);
    const stone = paintFacade(TOWER_FACADES.stone, 3.5, size);
    const metalAt = (maps: typeof curtain, fx: number, fy: number): number =>
      maps.surface[(Math.floor(fy * size) * size + Math.floor(fx * size)) * 4 + 2] ?? 0;
    /* Low in a pane of the first bay (below any blind), and the stone's wall beside its window. */
    expect(metalAt(curtain, 0.06, 0.05)).toBeGreaterThan(150);
    expect(metalAt(stone, 0.005, 0.08)).toBeLessThan(20);
  });

  it('lights some rooms after dark, never all and never none', () => {
    const maps = paintFacade(TOWER_FACADES.residential, 3.5, 128);
    let lit = 0;
    let pixels = 0;
    for (let i = 0; i < maps.glow.length; i += 4) {
      pixels += 1;
      if ((maps.glow[i] ?? 0) > 0) lit += 1;
    }
    expect(lit / pixels).toBeGreaterThan(0.05);
    expect(lit / pixels).toBeLessThan(0.6);
  });

  it('paints the same city on every device', () => {
    const a = paintFacade(TOWER_FACADES.fins, 3.5, 32);
    const b = paintFacade(TOWER_FACADES.fins, 3.5, 32);
    expect(a.colour).toEqual(b.colour);
    expect(a.normal).toEqual(b.normal);
  });
});
