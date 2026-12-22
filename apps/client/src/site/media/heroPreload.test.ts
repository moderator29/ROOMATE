import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';
import { HERO_LIGHTS } from './landingPictures.ts';
import { COVERS } from './TwoWay.tsx';

type Asked = Record<string, unknown>;

/** Runs the script at the top of `index.html` on a screen of one shape, and hands back the pictures it asks for. */
function asked(upright: boolean): Asked[] {
  const page = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
  const script = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(([, code = '']) => code)
    .find((code) => code.includes('/media/landing/'));
  if (script === undefined) throw new Error('index.html asks for no hero');
  const links: Asked[] = [];
  runInNewContext(script, {
    location: { pathname: '/', search: '', hash: '' },
    matchMedia: (query: string) => ({ matches: query.includes('max-aspect-ratio') && upright }),
    navigator: {},
    document: {
      documentElement: { dataset: {} },
      createElement: () => ({}),
      head: { appendChild: (link: Asked) => links.push(link) },
    },
  });
  return links.filter((link) => link['as'] === 'image');
}

it.each([
  ['tall', true],
  ['wide', false],
] as const)('asks early for the %s hero alone, as the hero itself does', (shape, upright) => {
  const links = asked(upright);
  expect(links).toHaveLength(1);
  expect(links[0]?.['imageSrcset']).toBe(HERO_LIGHTS.morning.sizes?.[shape]);
  expect(links[0]?.['imageSizes']).toBe(COVERS[shape]);
  expect(links[0]?.['href']).toBeUndefined();
});
