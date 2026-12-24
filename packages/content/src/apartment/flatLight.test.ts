import { describe, expect, it } from 'vitest';
import { homeLightAt, lampAt } from '../interior/shell.js';
import { FLAT_3B } from './flat-3b.js';
import { FLAT_LAMPS_DRAWN, FLAT_LIGHT } from './flatLight.js';

describe('the light in Flat 3B', () => {
  it('has a lamp for every room, and never more than are drawn', () => {
    for (const room of FLAT_3B.rooms) {
      const lamps = FLAT_LIGHT.lamps.filter((lamp) => lamp.room === room.id);
      expect(lamps.length, room.id).toBeGreaterThan(0);
      expect(lamps.length, room.id).toBeLessThanOrEqual(FLAT_LAMPS_DRAWN);
      /* And one of them is up in the evening, so nobody lives in a dark room. */
      expect(Math.max(...lamps.map((lamp) => lampAt(lamp, 21))), room.id).toBeGreaterThan(1.5);
    }
    const rooms = new Set<string>(FLAT_3B.rooms.map((room) => room.id));
    expect(FLAT_LIGHT.lamps.filter((lamp) => !rooms.has(lamp.room))).toEqual([]);
  });

  it('is the sun by day and the lamps by night', () => {
    const noon = homeLightAt({ light: FLAT_LIGHT }, 12);
    const night = homeLightAt({ light: FLAT_LIGHT }, 21);
    expect(night.key.intensity).toBeLessThan(noon.key.intensity / 10);
    /* The sky's own part of the fill: by night the rest is the lamps', off the walls. */
    const sky = ({ fill, fillTint }: typeof noon): number => fill * (1 - (fillTint?.share ?? 0));
    expect(sky(night)).toBeLessThan(sky(noon) / 5);
    for (const lamp of FLAT_LIGHT.lamps) expect(lampAt(lamp, 21)).toBeGreaterThan(lampAt(lamp, 12));
  });
});
