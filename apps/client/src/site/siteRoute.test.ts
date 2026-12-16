import { describe, expect, it } from 'vitest';
import { pathFor, surfaceFor, type Address } from './siteRoute.ts';

const at = (pathname: string, extra: Partial<Address> = {}): Address => ({
  pathname,
  search: '',
  hash: '',
  standalone: false,
  ...extra,
});

describe('surfaceFor', () => {
  it('shows the landing at the bare root', () => {
    expect(surfaceFor(at('/'))).toEqual({ kind: 'landing' });
  });

  it('keeps every hash route in the game', () => {
    expect(surfaceFor(at('/', { hash: '#play' }))).toEqual({ kind: 'game' });
    expect(surfaceFor(at('/', { hash: '#home' }))).toEqual({ kind: 'game' });
  });

  it('lets the landing jump to its own sections', () => {
    expect(surfaceFor(at('/', { hash: '#s-world' }))).toEqual({ kind: 'landing' });
    expect(surfaceFor(at('/', { hash: '#top' }))).toEqual({ kind: 'landing' });
  });

  it('opens the game for the installed app', () => {
    expect(surfaceFor(at('/', { standalone: true }))).toEqual({ kind: 'game' });
  });

  it('opens the game for any query the app reads', () => {
    expect(surfaceFor(at('/', { search: '?viewer' }))).toEqual({ kind: 'game' });
    expect(surfaceFor(at('/', { search: '?debug&at=flat' }))).toEqual({ kind: 'game' });
  });

  it('still lands a link that only carries tracking tags', () => {
    expect(surfaceFor(at('/', { search: '?utm_source=chat&ref=friend' }))).toEqual({
      kind: 'landing',
    });
  });

  it('serves the site pages by path, with or without a trailing slash', () => {
    expect(surfaceFor(at('/privacy'))).toEqual({ kind: 'page', page: 'privacy' });
    expect(surfaceFor(at('/guide/'))).toEqual({ kind: 'page', page: 'guide' });
    expect(surfaceFor(at('/faq'))).toEqual({ kind: 'page', page: 'faq' });
    expect(surfaceFor(at('/terms', { standalone: true }))).toEqual({ kind: 'page', page: 'terms' });
  });

  it('treats /play and anything unknown as the game', () => {
    expect(surfaceFor(at('/play'))).toEqual({ kind: 'game' });
    expect(surfaceFor(at('/play', { hash: '#home' }))).toEqual({ kind: 'game' });
  });
});

describe('pathFor', () => {
  it('round-trips every surface', () => {
    expect(pathFor({ kind: 'landing' })).toBe('/');
    expect(pathFor({ kind: 'page', page: 'rules' })).toBe('/rules');
    expect(pathFor({ kind: 'game' })).toBe('/play');
  });
});
