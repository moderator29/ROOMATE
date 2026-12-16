import { describe, expect, it } from 'vitest';
import { SNOW_PLOUGH, vehicleKind } from '@roomate/content';
import { emptyPart, isPlough, placePlough } from './ploughs.ts';

describe('the snow ploughs', () => {
  it('are a share of the pickups and nothing else', () => {
    const ids = Array.from({ length: 400 }, (_, i) => i + 1);
    const ploughs = ids.filter((id) => isPlough(id, 'pickup')).length / ids.length;
    expect(ploughs).toBeGreaterThan(SNOW_PLOUGH.share - 0.12);
    expect(ploughs).toBeLessThan(SNOW_PLOUGH.share + 0.12);
    expect(ids.some((id) => isPlough(id, 'sedan') || isPlough(id, 'city-bus'))).toBe(false);
  });

  it('keeps the same pickup a plough from frame to frame', () => {
    for (let id = 1; id < 50; id += 1) expect(isPlough(id, 'pickup')).toBe(isPlough(id, 'pickup'));
  });

  it('puts the blade in front of the nose, wider than the truck, and the beacon on the roof', () => {
    const kind = vehicleKind('pickup');
    const blade = emptyPart();
    const beacon = emptyPart();
    for (const facing of [0, Math.PI / 2, 2.4]) {
      placePlough({ x: 10, z: -4, facing, kindId: 'pickup' }, blade, beacon);
      const ahead = (blade.x - 10) * Math.sin(facing) + (blade.z + 4) * Math.cos(facing);
      expect(ahead).toBeGreaterThan(kind.length / 2);
      expect(blade.sx).toBeGreaterThan(kind.width);
      expect(blade.y - blade.sy / 2).toBeGreaterThanOrEqual(0);
      expect(beacon.y).toBeGreaterThan(kind.height);
      expect(Math.hypot(beacon.x - 10, beacon.z + 4)).toBeLessThan(kind.length / 2);
    }
  });
});
