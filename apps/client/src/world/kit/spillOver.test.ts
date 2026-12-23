import { describe, expect, it } from 'vitest';
import { FRONTAGE, MARKET_ROW_KIT, WINDOW_LIGHT_LIFT_M } from '@roomate/content';
import { HOME_ON_STREET } from '../marketRowLayout.ts';
import { MARKET_ROW_KIT_PLAN } from '../marketRow.ts';
import { snowReliefGeometry } from '../winter/snowRelief.ts';
import { addKitBuilding, kitBatches } from './kitBuilding.ts';
import { spillOver } from './spillOver.ts';

const plot = MARKET_ROW_KIT_PLAN.plots.find(({ id }) => id === HOME_ON_STREET?.id);
if (plot === undefined) throw new Error('nobody lives here');
const batches = kitBatches();
addKitBuilding(batches, plot, MARKET_ROW_KIT, true);
const sheets = batches.spill.build();
if (sheets === null) throw new Error('every window is dark');
const lit = spillOver(snowReliefGeometry(), sheets);

describe('the windows’ light on the snow', () => {
  it('lies under everybody’s paws', () => {
    sheets.computeBoundingBox();
    const top = (sheets.boundingBox?.max.y ?? 1) - FRONTAGE.surfaceY;
    expect(top).toBeLessThan(0.02);
    expect(WINDOW_LIGHT_LIFT_M).toBeLessThan(0.02);
  });

  it('is worn by the snow that stands over it, no brighter than it is on the ground', () => {
    if (lit === null) throw new Error('the snow stays dark');
    const at = lit.getAttribute('position');
    const colour = lit.getAttribute('color');
    expect(at.count / 3).toBeGreaterThan(20);
    expect(at.count / 3).toBeLessThan(900);
    const brightest = Math.max(...Array.from({ length: at.count }, (_, i) => colour.getX(i)));
    expect(brightest).toBeGreaterThan(0.1);
    expect(brightest).toBeLessThan(1);
    for (let i = 0; i < at.count; i += 1)
      if (colour.getX(i) > 0)
        expect(at.getY(i) - FRONTAGE.surfaceY).toBeGreaterThan(WINDOW_LIGHT_LIFT_M / 2);
  });
});
