import { describe, expect, it } from 'vitest';
import { signalAt } from '@roomate/sim';
import { distance } from './geometry2d.ts';
import { harnessScene } from './harness/scenes.ts';
import { layoutRoads } from './layout.ts';
import { signalPoles } from './signalPoles.ts';
import { signalRoadLights } from './TrafficSignals.tsx';

const layout = layoutRoads(harnessScene('junction').network);
const poles = signalPoles(layout);

describe('signal poles', () => {
  it('stands two poles at every arm of a signalled junction, one primary', () => {
    expect(poles).toHaveLength(8);
    for (const seg of layout.segments) {
      const mine = poles.filter((p) => p.id.includes(`-${seg.id}-`));
      expect(mine).toHaveLength(2);
      expect(mine.filter((p) => p.primary)).toHaveLength(1);
    }
  });

  it('keeps every pole on the footway, off the carriageway', () => {
    for (const pole of poles) {
      for (const seg of layout.segments) {
        const nearest = Math.min(...seg.centre.map((c) => distance(c, pole.at)));
        expect(nearest).toBeGreaterThan(seg.halfWidth - 0.01);
      }
    }
  });

  it('puts a mast over the main road, never over a one-lane approach', () => {
    for (const pole of poles) {
      const main = pole.id.includes('ring-');
      if (pole.primary && main) expect(pole.mastReach).toBeGreaterThan(3);
      if (!main) expect(pole.mastReach).toBe(0);
    }
  });

  it('shows crossing streets different phases, as the sim does', () => {
    const groups = new Set(poles.map((p) => p.group));
    expect(groups).toEqual(new Set([0, 1]));
    for (let t = 0; t < 120; t += 1) {
      const state = signalAt('jn-centre', t);
      const lights = signalRoadLights(poles, new Map([['jn-centre', state]]), true);
      const greens = lights.filter((l) => l.colour === '#18f08c').length;
      if (state.groups[0] === 'green' || state.groups[1] === 'green') expect(greens).toBe(4);
    }
  });
});
