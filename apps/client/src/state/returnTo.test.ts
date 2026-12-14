/**
 * The navigation sweep the 10 December audit asked for, as a test.
 *
 * It reads the screens themselves rather than a list somebody keeps by
 * hand, so a screen written next week is covered the day it is written.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ROUTES, type Route } from './router.ts';
import { RETURN_TO, hasBack, returnFrom } from './returnTo.ts';

const SCREENS = fileURLToPath(new URL('../screens', import.meta.url));

/** Every screen source, including the ones in a lane's own folder. */
function sources(dir: string): readonly { readonly path: string; readonly text: string }[] {
  const out: { path: string; text: string }[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      out.push(...sources(path));
      continue;
    }
    if (!entry.endsWith('.tsx')) continue;
    if (entry.endsWith('.test.tsx')) continue;
    out.push({ path, text: readFileSync(path, 'utf8') });
  }
  return out;
}

/**
 * The screens that draw a back paddle, by the file they live in: in their
 * own sub-header, or in the side-sheet frame that carries one.
 */
function withBackArrow(): readonly string[] {
  return sources(SCREENS)
    .filter((file) => /<(?:SubHeader|ScreenSheet)\b/.test(file.text))
    .map((file) => file.path);
}

describe('the return table', () => {
  it('names only routes the router knows', () => {
    for (const [from, to] of Object.entries(RETURN_TO)) {
      expect(ROUTES).toContain(from);
      expect(ROUTES).toContain(to);
    }
  });

  it('never sends a screen back to itself', () => {
    for (const [from, to] of Object.entries(RETURN_TO)) expect(to).not.toBe(from);
  });

  it('sends the money screens back to the Jar, not to Home', () => {
    /*
     * Named rather than derived, because "every chain reaches Home" is true
     * of a table that sends everything straight there — which is the one
     * wrong answer that looks right. These four are the shape of the game:
     * the Jar is a place, and its screens belong to it.
     */
    expect(returnFrom('papers')).toBe('jar');
    expect(returnFrom('trail')).toBe('jar');
    expect(returnFrom('stash')).toBe('jar');
    expect(returnFrom('send')).toBe('jar');
    expect(returnFrom('wardrobe')).toBe('inventory');
    expect(returnFrom('mileposts')).toBe('den');
  });

  it('always reaches Home, and never goes round in a circle', () => {
    for (const start of Object.keys(RETURN_TO) as Route[]) {
      const walked = new Set<Route>([start]);
      let at = start;
      for (let step = 0; step < ROUTES.length; step += 1) {
        at = returnFrom(at);
        if (at === 'home') break;
        expect(walked.has(at)).toBe(false);
        walked.add(at);
      }
      expect(at).toBe('home');
    }
  });

  it('is shallow: nowhere is more than three presses from Home', () => {
    /*
     * Not a style rule. ROOMATE is played on a phone held sideways, and a
     * screen four presses deep is a screen a player gets lost in and a
     * screen the pause map has to apologise for.
     */
    for (const start of Object.keys(RETURN_TO) as Route[]) {
      let at = start;
      let presses = 0;
      while (at !== 'home' && presses < 10) {
        at = returnFrom(at);
        presses += 1;
      }
      expect(presses).toBeLessThanOrEqual(3);
    }
  });

  it('calls Home itself no screen with a back arrow', () => {
    expect(hasBack('home')).toBe(false);
    expect(hasBack('title')).toBe(false);
    expect(hasBack('boot')).toBe(false);
    expect(hasBack('play')).toBe(false);
  });
});

describe('every screen that draws a back arrow', () => {
  it('is found at all, so a silent rename cannot empty this suite', () => {
    expect(withBackArrow().length).toBeGreaterThan(20);
  });

  it('lets the table answer, rather than naming its own destination', () => {
    /*
     * `back('home')` in a screen is a second copy of the table that nothing
     * keeps in step. The router's own default reads the table, so the
     * screens pass nothing.
     */
    const named: string[] = [];
    for (const file of withBackArrow()) {
      const text = readFileSync(file, 'utf8');
      if (/\bback\(\s*['"]/.test(text)) named.push(file.replace(`${SCREENS}/`, ''));
    }
    expect(named).toEqual([]);
  });
});
