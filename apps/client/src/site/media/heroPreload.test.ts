import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { HERO_CAST, HERO_SCENE } from './landingPictures.ts';

it('asks for the hero in index.html by the names the hero uses', () => {
  const page = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
  const asked = [...page.matchAll(/ask\('(\/media[^']+)' \+ shape \+ '([^']+)'/g)];
  const paths = (shape: string): string[] =>
    asked.map(([, before = '', after = '']) => `${before}${shape}${after}`);
  expect(paths('wide')).toEqual([HERO_SCENE.wide, HERO_CAST.wide]);
  expect(paths('tall')).toEqual([HERO_SCENE.tall, HERO_CAST.tall]);
});
