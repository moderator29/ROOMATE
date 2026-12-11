/**
 * Food names are not people, and half of them are plural.
 *
 * "Carrots is in the bag" shipped for a fortnight because the line was
 * written for one thing and the kitchen sells bunches. A food name can be
 * "Rice" or "Spring onions", so any line that a food name is poured into
 * must read for both. The only safe shape is one that never agrees with
 * its subject: no verb after the hole, or a past participle.
 *
 * It reads the screens rather than a list kept by hand, so a line written
 * next week is covered the day somebody fills it with a food.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LARDER_COPY, type LarderCopyId } from '@roomate/content';

const LARDER = fileURLToPath(new URL('.', import.meta.url));

/** Every source in this folder, tests aside. */
function sources(dir: string): readonly string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      out.push(...sources(path));
      continue;
    }
    if (!/\.tsx?$/.test(entry) || entry.includes('.test.')) continue;
    out.push(readFileSync(path, 'utf8'));
  }
  return out;
}

/**
 * The copy ids the screens fill with a food or meal name.
 *
 * `kitchenName` is the one way a food's name reaches a line, so the call
 * itself is the evidence — nobody has to remember to add an id here.
 */
function foodLines(): readonly LarderCopyId[] {
  const found = new Set<LarderCopyId>();
  const call = /larderText\(\s*'([^']+)'\s*,\s*\{\s*name:\s*kitchenName\(/g;
  for (const text of sources(LARDER)) {
    for (const match of text.matchAll(call)) {
      const id = match[1];
      if (id !== undefined && id in LARDER_COPY) found.add(id as LarderCopyId);
    }
  }
  return [...found];
}

/** Verbs that pick a side: one of these after the hole breaks half the shop. */
const AGREES = [
  'is',
  'was',
  'has',
  'does',
  'goes',
  'sits',
  'stays',
  'comes',
  'looks',
  'needs',
  'costs',
  'fits',
  'are',
  'were',
  'have',
  'do',
];

describe('lines that take a food name', () => {
  it('finds the lines the screens actually fill', () => {
    expect(foodLines().length).toBeGreaterThan(1);
  });

  it('never puts a verb that agrees straight after the name', () => {
    for (const id of foodLines()) {
      const line: string = LARDER_COPY[id];
      for (const verb of AGREES) {
        expect(line, `${id} reads wrong for a plural food`).not.toMatch(
          new RegExp(`\\{name\\}\\s+${verb}\\b`, 'i'),
        );
      }
    }
  });

  it('still covers the line that shipped wrong', () => {
    expect(foodLines()).toContain('larder.list.bought');
    expect(LARDER_COPY['larder.list.bought']).toBe('{name}, in the bag.');
  });
});
