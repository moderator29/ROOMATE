import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SITE_PAGES } from '../siteRoute.ts';
import { SHARE, sharedAs, siteAddress } from './share.ts';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

it('gives every page its own card, with a picture that exists', () => {
  const html = read('../../../index.html').replace(
    '<meta property="og:type"',
    '<meta property="og:url" content="https://roomate.test/" /><meta property="og:type"',
  );
  expect(existsSync(new URL('../../../public/share/home.jpg', import.meta.url))).toBe(true);
  for (const page of SITE_PAGES) {
    const own = sharedAs(html, page);
    const { title, line } = SHARE[page];
    expect(own).toContain(`<title>${title}</title>`);
    /* The page's own, the open graph's and the twitter card's. */
    expect(own.split(title)).toHaveLength(4);
    expect(own.split(line)).toHaveLength(4);
    expect(own).toContain(`content="https://roomate.test/${page}"`);
    expect(own).toContain(`/share/${page}.jpg`);
    expect(own).not.toContain('/share/home.jpg');
    expect(existsSync(new URL(`../../../public/share/${page}.jpg`, import.meta.url))).toBe(true);
  }
});

it('is served at every address the site has', () => {
  const { rewrites } = JSON.parse(read('../../../../../vercel.json')) as {
    rewrites: { source: string; destination: string }[];
  };
  expect(rewrites).toEqual([
    { source: '/play', destination: '/index.html' },
    { source: `/:page(${[...SITE_PAGES].join('|')})`, destination: '/:page.html' },
  ]);
});

it('knows the full address of the game from what was set, else from the host', () => {
  expect(siteAddress({})).toBeNull();
  expect(siteAddress({ VITE_SITE_URL: ' ', VERCEL_PROJECT_PRODUCTION_URL: '' })).toBeNull();
  expect(siteAddress({ VERCEL_PROJECT_PRODUCTION_URL: 'play.example' })).toBe(
    'https://play.example',
  );
  expect(
    siteAddress({
      VITE_SITE_URL: 'https://a.example/',
      VERCEL_PROJECT_PRODUCTION_URL: 'b.example',
    }),
  ).toBe('https://a.example');
});
