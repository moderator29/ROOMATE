/**
 * What ROOMATE is sold on: the flat, the flatmates and the breakfast. Never
 * the price, and never what it runs on. Both are said where they help
 * somebody get in (the questions, the guide, the foot of the page) and never
 * in the hero, in the page's own tags, or on anything a pasted link shows.
 */

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DOCS } from './docs.ts';
import { FAQ } from './faq.ts';
import { HERO } from './landing.ts';
import { SHARE } from './share.ts';
import { PAGE_TITLES } from './site.ts';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

/** Every string in a table of copy, at any depth. */
function words(copy: unknown): readonly string[] {
  if (typeof copy === 'string') return [copy];
  if (typeof copy === 'function') return [String(copy)];
  if (typeof copy !== 'object' || copy === null) return [];
  return Object.values(copy).flatMap(words);
}

const page = read('../../../index.html');
const tags = [
  ...[...page.matchAll(/<meta\b[^>]*?\bcontent="([^"]*)"/g)].map((tag) => tag[1] ?? ''),
  /<title>([^<]*)</.exec(page)?.[1] ?? '',
];
/** The function that draws the landing's own share picture. */
const drawn = /function home[\s\S]*?\n}/.exec(
  read('../../../../../tools/stills/share-cards.ts'),
)?.[0];
const manifest: unknown = JSON.parse(read('../../../public/manifest.webmanifest'));

it.each([
  ['the hero', words(HERO)],
  ['the page’s tags', tags],
  ['the page titles', words(PAGE_TITLES)],
  ['the share cards', words(SHARE)],
  ['the share picture', words(drawn)],
  ['the installed app', words(manifest)],
])('sells the flat and not the price: %s', (_, said) => {
  expect(said.length).toBeGreaterThan(0);
  expect(said.filter((line) => /\b(free|browsers?)\b/i.test(line))).toEqual([]);
});

it('opens on the founder’s own words, on the page and on a pasted link', () => {
  const headline = `${HERO.greeting.join(' ')} ${HERO.title.join(' ')}`;
  expect(headline).toBe('Good morning. Someone ate your breakfast.');
  expect(HERO.pitch.join(' ')).toBe('Your flat. Your roommates. Your problem.');
  expect(HERO.play).toBe('Play ROOMATE');
  expect(tags.filter((tag) => tag === headline)).toHaveLength(2);
  expect(tags.filter((tag) => tag === HERO.pitch.join(' '))).toHaveLength(2);
});

it('promises no way in that a build with accounts does not have', () => {
  const said = [...words(DOCS), ...words(FAQ)];
  expect(said.length).toBeGreaterThan(100);
  expect(said.filter((line) => /\bguests?\b|play straight away/i.test(line))).toEqual([]);
});
