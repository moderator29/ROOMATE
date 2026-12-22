import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type * as ComeBack from './comeBack.ts';

const SPOT = { place: 'mainland/riverside/market-row', landing: { x: 9, z: 4, facing: 1 } };
const note = new Map<string, string>();
const reload = vi.fn();

beforeEach(() => {
  note.clear();
  reload.mockClear();
  vi.stubGlobal('window', {
    location: { reload },
    sessionStorage: {
      getItem: (key: string) => note.get(key) ?? null,
      setItem: (key: string, value: string) => note.set(key, value),
      removeItem: (key: string) => note.delete(key),
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** The module as a freshly loaded page has it. */
async function page(): Promise<typeof ComeBack> {
  vi.resetModules();
  return import('./comeBack.ts');
}

it('loads the page once and opens it where he stood, then forgets', async () => {
  (await page()).comeBack(SPOT);
  expect(reload).toHaveBeenCalledTimes(1);

  const back = await page();
  expect(back.sentBackTo()).toMatchObject(SPOT);
  back.isBack();
  expect(back.sentBackTo()).toBeNull();
  /* And loading it again by hand starts at home: no going round in circles. */
  expect((await page()).sentBackTo()).toBeNull();
  expect(reload).toHaveBeenCalledTimes(1);
});

it('starts at home from a note that is old or cannot be read', async () => {
  vi.useFakeTimers();
  (await page()).comeBack(SPOT);
  vi.advanceTimersByTime(6 * 60_000);
  expect((await page()).sentBackTo()).toBeNull();
  note.set('roomate.comeback.v1', '{"place":7}');
  expect((await page()).sentBackTo()).toBeNull();
});
