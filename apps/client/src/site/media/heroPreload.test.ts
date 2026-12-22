import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { HERO_FULL } from './landingPictures.ts';

it('asks for the hero in index.html by the names the hero uses', () => {
  const page = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
  const asked = [...page.matchAll(/ask\('(\/media[^']+)' \+ shape \+ '([^']+)'/g)];
  const paths = (shape: string): string[] =>
    asked.map(([, before = '', after = '']) => `${before}${shape}${after}`);
  expect(paths('wide')).toEqual([HERO_FULL.wide]);
  expect(paths('tall')).toEqual([HERO_FULL.tall]);
});
