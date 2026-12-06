import { afterEach, describe, expect, it, vi } from 'vitest';
import { primeServerUrl, serverUrl } from './config.ts';

/**
 * `serverUrl` resolves in three steps and the most specific one wins. The
 * point of these tests is the deploy story: pointing the game at a new
 * server must be a text edit in `/server.json`, so a bad or missing file
 * must never take the game down, and a good one must be obeyed.
 *
 * The module caches the primed value, so each test states what the fetch
 * returns and then primes. A later successful prime overwrites an earlier
 * one, which is why the "wins" case runs last.
 */

/*
 * These tests run in the default node environment: there is no DOM, and
 * adding jsdom would be a new dependency, which CLAUDE.md section 7 forbids
 * without a dated line in docs/DECISIONS.md. The fallback branch only reads
 * two fields off `window.location`, so a stub of exactly those is enough and
 * keeps the test honest about what the code touches.
 */
const HOST = 'phone.local';

function stubWindow(): void {
  vi.stubGlobal('window', { location: { protocol: 'http:', hostname: HOST } });
}

function respondWith(body: unknown, ok = true): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve({ ok, json: () => Promise.resolve(body) } as unknown as Response)),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('serverUrl', () => {
  it('falls back to this host when there is no server.json', async () => {
    stubWindow();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('not found'))),
    );
    await primeServerUrl();
    expect(serverUrl()).toBe(`http://${HOST}:2567`);
  });

  it('ignores a file with an empty url', async () => {
    stubWindow();
    respondWith({ url: '' });
    await primeServerUrl();
    expect(serverUrl()).toBe(`http://${HOST}:2567`);
  });

  it('ignores a url that is not an http or ws origin', async () => {
    stubWindow();
    respondWith({ url: 'javascript:alert(1)' });
    await primeServerUrl();
    expect(serverUrl()).toBe(`http://${HOST}:2567`);
  });

  it('ignores a file that is not an object', async () => {
    stubWindow();
    respondWith('https://evil.example');
    await primeServerUrl();
    expect(serverUrl()).toBe(`http://${HOST}:2567`);
  });

  it('ignores a 404 rather than treating the body as config', async () => {
    stubWindow();
    respondWith({ url: 'https://wrong.example' }, false);
    await primeServerUrl();
    expect(serverUrl()).toBe(`http://${HOST}:2567`);
  });

  it('uses the url from server.json, without its trailing slash', async () => {
    respondWith({ url: 'https://roomate-server.up.railway.app/' });
    await primeServerUrl();
    expect(serverUrl()).toBe('https://roomate-server.up.railway.app');
  });
});
