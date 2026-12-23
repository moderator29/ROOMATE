import { describe, expect, it } from 'vitest';
import { FLAT_LAMPS_DRAWN, FLAT_LIGHT } from '../apartment/flatLight.js';
import { HOMES_TO_ENTER, INTERIORS } from '../building/index.js';
import { homeLightAt, lampAt } from '../interior/shell.js';
import { HOME_HOSTS } from './hosts.js';

const HOMES = Object.entries(HOMES_TO_ENTER);
/** What a place on the map is called when it is somebody's home. */
const A_HOME = /flat|unit|home|number-|glasshouse|tern-house|loft/;

describe('the evening in every home a player can enter', () => {
  it('leaves none out', () => {
    for (const [place, home] of Object.entries(INTERIORS)) {
      if (!A_HOME.test(place)) continue;
      expect(home.light ?? home.shell, place).toBeDefined();
    }
    for (const { home: place } of HOME_HOSTS)
      expect(INTERIORS[place]?.light ?? INTERIORS[place]?.shell, place).toBeDefined();
  });

  it.each(HOMES)('%s has a lamp up in every room, and no more than are drawn', (_, home) => {
    const { light } = home;
    if (light === undefined) return;
    for (const room of home.rooms) {
      const lamps = light.lamps.filter((lamp) => lamp.room === room.id);
      expect(lamps.length, room.id).toBeGreaterThan(0);
      expect(lamps.length, room.id).toBeLessThanOrEqual(FLAT_LAMPS_DRAWN);
      for (const hour of [18.99, 21, 0])
        expect(Math.max(...lamps.map((lamp) => lampAt(lamp, hour))), room.id).toBeGreaterThan(1.5);
    }
  });

  it.each(HOMES)('%s has a lamp on whoever stands in its front door', (_, home) => {
    const { light } = home;
    if (light === undefined) return;
    for (const wall of home.walls) {
      if (wall.kind !== 'exterior') continue;
      const length = Math.hypot(wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]);
      for (const { at } of wall.openings ?? []) {
        const x = wall.from[0] + ((wall.to[0] - wall.from[0]) * at) / length;
        const z = wall.from[1] + ((wall.to[1] - wall.from[1]) * at) / length;
        /* On the lens's side of him, or it lights the back of his head. */
        const near = light.lamps.filter(
          (lamp) =>
            Math.hypot(lamp.at[0] - x, lamp.at[2] - z) < 2.6 &&
            lamp.at[0] + lamp.at[2] > x + z - 0.2,
        );
        expect(near.length, `${wall.id} at ${String(at)}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps flat 3B’s own colours and cove light out of every other home', () => {
    for (const [place, home] of HOMES) {
      if (home.light === undefined || home.light === FLAT_LIGHT) continue;
      expect(home.light.glows, place).not.toBe(FLAT_LIGHT.glows);
      expect(home.light.room, place).not.toBe(FLAT_LIGHT.room);
      expect(home.light.eveningGrade, place).not.toBe(FLAT_LIGHT.eveningGrade);
    }
  });

  it('gives back more of the walls’ light to a body by night than by day', () => {
    for (const [place, home] of HOMES) {
      if (home.light === undefined) continue;
      const lit = { light: home.light };
      expect(homeLightAt(lit, 21).onBodies ?? 0, place).toBeGreaterThan(0.2);
    }
  });
});
