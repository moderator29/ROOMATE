import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { profiles } from './profiles.ts';
import { readProfiles } from './readProfiles.ts';

const PUBLIC = resolve(__dirname, '../../../public');

describe('site profiles', () => {
  const all = profiles();

  it('are what the game says today', async () => {
    const today = `${JSON.stringify(readProfiles(), null, 2)}\n`;
    await expect(today).toMatchFileSnapshot('./profiles.json');
  });

  it('lists every raccoon once, flatmates first', () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    const firstStranger = all.findIndex((p) => !p.flatmate);
    expect(all.slice(firstStranger).every((p) => !p.flatmate)).toBe(true);
  });

  it('shows trait bars only where the game has tuning, all between 0 and 1', () => {
    for (const profile of all) {
      expect(profile.traits !== null).toBe(profile.flatmate);
      for (const value of Object.values(profile.traits ?? {})) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });

  it('points at portraits that exist', () => {
    for (const profile of all) {
      expect(existsSync(`${PUBLIC}${profile.head}`), profile.head).toBe(true);
      expect(existsSync(`${PUBLIC}${profile.body}`), profile.body).toBe(true);
    }
  });
});
