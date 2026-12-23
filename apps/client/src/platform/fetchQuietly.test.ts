import { afterEach, expect, it, vi } from 'vitest';
import { fetchQuietly } from './fetchQuietly.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

const FILES = Array.from({ length: 12 }, (_, i) => `/assets/${String(i)}.js`);

it('asks for every file once, at low priority, a few at a time', async () => {
  let open = 0;
  let most = 0;
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string, { priority }: RequestInit) => {
    expect(priority).toBe('low');
    asked.push(url);
    open += 1;
    most = Math.max(most, open);
    await new Promise((resolve) => setTimeout(resolve, 1));
    open -= 1;
    return { arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) };
  });
  await fetchQuietly(FILES, new AbortController().signal);
  expect([...asked].sort()).toEqual([...FILES].sort());
  expect(most).toBeLessThanOrEqual(4);
});

it('goes on past a file that fails, and asks for nothing more once stopped', async () => {
  const stop = new AbortController();
  let asked = 0;
  vi.stubGlobal('fetch', () => {
    asked += 1;
    if (asked === 6) stop.abort();
    return Promise.reject(new TypeError('Failed to fetch'));
  });
  await fetchQuietly(FILES, stop.signal);
  expect(asked).toBeGreaterThanOrEqual(6);
  expect(asked).toBeLessThan(FILES.length);
});
