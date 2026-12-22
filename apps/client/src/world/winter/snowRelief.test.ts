import { describe, expect, it } from 'vitest';
import { FRONTAGE, HOME_LOT, SNOW_CREW, SNOW_RELIEF, WINDOW_LIGHT_LIFT_M } from '@roomate/content';
import { snowReliefGeometry } from './snowRelief.ts';

const geometry = snowReliefGeometry();
const at = geometry.getAttribute('position');
const facing = geometry.getAttribute('normal');
const spots = Array.from({ length: at.count }, (_, i) => ({
  x: at.getX(i),
  up: at.getY(i) - FRONTAGE.surfaceY,
  z: at.getZ(i),
  ny: facing.getY(i),
}));
const wall = HOME_LOT.z + HOME_LOT.depth / 2;

describe('what lies in the snow outside Number 14', () => {
  it('costs less than two thousand triangles', () => {
    expect((geometry.index?.count ?? 0) / 3).toBeLessThan(2000);
  });

  it('lies on the pavement, facing the sky, between the wall and the kerb', () => {
    for (const spot of spots) {
      expect(spot.up).toBeGreaterThan(0);
      expect(spot.up).toBeLessThan(0.32);
      expect(spot.ny).toBeGreaterThan(0);
      expect(spot.z).toBeGreaterThan(wall - 0.01);
      expect(spot.z).toBeLessThan(19.4);
    }
  });

  it('leaves the doorstep clear of the drift', () => {
    const step = spots.filter(
      ({ x, z }) => Math.abs(x - HOME_LOT.x) < SNOW_RELIEF.drift.doorM - 0.05 && z < wall + 0.05,
    );
    expect(step).toHaveLength(0);
  });

  it('is swept from the door to the heap the neighbours are at', () => {
    const { line } = SNOW_RELIEF.path;
    const [door, end] = [line[0], line[line.length - 1] ?? line[0]];
    expect(Math.hypot(end[0] - SNOW_CREW.feud.x, end[1] - SNOW_CREW.feud.z)).toBeLessThan(0.8);
    expect(Math.abs(door[0] - HOME_LOT.x)).toBeLessThan(0.5);
  });

  it('lies under the light of the windows, all but the drift at the wall', () => {
    for (const { up, z } of spots)
      if (z > wall + SNOW_RELIEF.drift.widthM * 1.3) expect(up).toBeLessThan(WINDOW_LIGHT_LIFT_M);
  });
});
