/**
 * A picture is what a player gets. The tools saved a profile with reduced
 * motion on, so the first look never ran in them, and the black first
 * picture of a club was in none.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seedScript } from '../perf/browser.ts';

const TOOLS = resolve(import.meta.dirname, '..');
/** Draws the website's share cards, which hold still, and never opens the game. */
const NOT_THE_GAME = ['stills/share-cards.ts'];

describe("the picture tools play with a player's settings", () => {
  it('leave motion on, unless reduced motion is what is asked for', () => {
    expect(seedScript('medium')).toContain('\\"reducedMotion\\":false');
    expect(seedScript('medium', true)).toContain('\\"reducedMotion\\":true');
  });

  it('and none turns it off for itself', () => {
    const still = readdirSync(TOOLS, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
      .filter((file) =>
        /reducedMotion: (true|'reduce')/.test(readFileSync(resolve(TOOLS, file), 'utf8')),
      );
    expect(still).toEqual(NOT_THE_GAME);
  });
});
