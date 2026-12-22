/**
 * A wait never looks frozen.
 *
 * A player who asks for less motion gets none, by a rule in `global.css`
 * that stops every animation there is. A spinner that has stopped says "this
 * has crashed", so the marks that say "working" are let through it
 * (DECISIONS, 22 December: a spinner or a running bar still turns). They
 * carry `data-working`, and the blanket rule must step round it.
 *
 * `tests/e2e/waits-keep-turning.spec.ts` watches the same thing move in a
 * real browser; this guard is the quick half.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const read = (path: string): string =>
  readFileSync(fileURLToPath(new URL(`../../apps/client/src/${path}`, import.meta.url)), 'utf8');

/** Every selector a sheet uses to stop animations with `!important`. */
export function blanketSelectors(css: string): string[] {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const found: string[] = [];
  for (const [, selectors = '', body = ''] of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/animation-duration\s*:[^;]*!important/.test(body)) continue;
    found.push(...selectors.split(',').map((one) => one.trim()));
  }
  return found;
}

/** Whether a selector ends on every element, a spinner among them. */
export const catchesAWait = (selector: string): boolean => /(^|\s)\*$/.test(selector);

describe('a wait keeps turning when less motion is asked for', () => {
  it('knows a blanket rule that would freeze one', () => {
    expect(blanketSelectors('a, * { animation-duration: 0s !important; }')).toEqual(['a', '*']);
    expect(catchesAWait('*')).toBe(true);
    expect(catchesAWait("html[data-motion='reduced'] *")).toBe(true);
    expect(catchesAWait('*:not([data-working])')).toBe(false);
  });

  it('steps round the marks that say "working"', () => {
    const selectors = blanketSelectors(read('styles/global.css'));
    /* Both ways of asking: the phone's own setting, and the one in Settings. */
    expect(selectors.filter((one) => one.includes(':not([data-working])'))).toHaveLength(2);
    expect(selectors.filter(catchesAWait)).toEqual([]);
  });

  it.each(['kit/Spinner.tsx', 'kit/Progress.tsx', 'ui/Spinner.tsx', 'threshold/Threshold.tsx'])(
    '%s says it is working',
    (file) => {
      expect(read(file)).toMatch(/data-working=/);
    },
  );
});
