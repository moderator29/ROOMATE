/**
 * Nobody can walk into Loft 3B until every room in it is finished.
 *
 * It is in the tree, behind `HOME_FLAG`, with rooms still empty. Everything
 * a player could be offered it by is read here with the flag as it ships:
 * the places a map, a listing or a travel screen shows, the interiors a door
 * can open on, the portals doors are, and where he first stands. Then the
 * client's own source is read, so no screen reaches round those lists for it.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as content from '../../packages/content/src/index.ts';

const { HOME_FLAG, INTERIORS, LOFT_3B, LOFT_UNIT, SEED_PLACES, loftIsHome } = content;
const CLIENT = fileURLToPath(new URL('../../apps/client/src', import.meta.url));

/** Where the loft's name may be written in the client: what draws it, and pages a build leaves out. */
const ALLOWED = /^(scene\/home\/|scene\/props\/kinds\/loft|dev\/)|\.test\.tsx?$/;

function sources(dir: string, under = ''): string[] {
  return readdirSync(join(dir, under), { withFileTypes: true }).flatMap((entry) => {
    const path = under === '' ? entry.name : `${under}/${entry.name}`;
    if (entry.isDirectory()) return sources(dir, path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** Whether a value says the loft's name or address anywhere in it. */
const saysLoft = (value: unknown): boolean => {
  const said = JSON.stringify(value) ?? '';
  return said.includes(LOFT_3B.id) || said.includes(LOFT_UNIT);
};

describe('Loft 3B is shut', () => {
  it('ships with the flag on the flat, for a player alone and for a shared one', () => {
    expect(HOME_FLAG.live).toBe('flat');
    expect(loftIsHome(false)).toBe(false);
    expect(loftIsHome(true)).toBe(false);
  });

  it('is on no map, listing or travel screen, and no place leads to it', () => {
    expect(SEED_PLACES.filter(saysLoft).map((place) => place.id)).toEqual([]);
  });

  it('is behind no door: no interior is it, holds it or opens on it', () => {
    const found = Object.entries(INTERIORS).filter(
      ([address, interior]) =>
        address === LOFT_UNIT || interior.id === LOFT_3B.id || saysLoft(interior),
    );
    expect(found.map(([address]) => address)).toEqual([]);
  });

  it('is named by nothing else content offers', () => {
    const own = new Set([
      /* The home itself, its address, its flag and its row waiting for the flag. */
      ...['HOME_FLAG', 'LOFT_3B', 'LOFT_UNIT', 'LOFT_PLACE'],
      /* What stands outside each home's windows, by its id: looked up by a home already open. */
      ...['INTERIOR_SETTINGS', 'HOME_SETTINGS'],
    ]);
    const everything: Readonly<Record<string, unknown>> = content;
    const others = Object.entries(everything)
      .filter(([name, value]) => !own.has(name) && typeof value !== 'function')
      .filter(([, value]) => saysLoft(value instanceof Map ? Array.from<unknown>(value) : value))
      .map(([name]) => name);
    expect(others).toEqual([]);
  });

  it('is asked for by no screen: only what draws it, and pages left out of a build, say its name', () => {
    const named = sources(CLIENT)
      .filter((path) => !ALLOWED.test(path))
      .filter((path) =>
        /loft-3b|LOFT_3B|LOFT_UNIT|LOFT_PLACE|HOME_FLAG|loftIsHome/.test(
          readFileSync(join(CLIENT, path), 'utf8'),
        ),
      );
    expect(named).toEqual([]);
  });

  it('has its preview page left out of a production build', () => {
    const app = readFileSync(join(CLIENT, 'app/App.tsx'), 'utf8');
    expect(app).toMatch(/const DevRoutes = import\.meta\.env\.DEV\s*\?/);
    expect(app).toMatch(/if \(DevRoutes === null\) return game;/);
  });
});
