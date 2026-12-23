import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** The share, on a clock that only work moves, with what a press would call. */
async function share() {
  let clock = 1000;
  let press: () => void = () => undefined;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.stubGlobal('window', {
    addEventListener: (_: string, heard: () => void) => {
      press = heard;
    },
  });
  const { shareLeft, fromShare } = await import('./arrivalShare.ts');
  const take = (ms: number): void => {
    fromShare(() => {
      clock += ms;
    });
  };
  return { shareLeft, take, press: () => press(), wait: (ms: number) => (clock += ms) };
}

it('is one share for everybody, and a new one each frame', async () => {
  const { shareLeft, take } = await share();
  expect(shareLeft(1)).toBe(true);
  take(3);
  expect(shareLeft(1)).toBe(true);
  take(3);
  expect(shareLeft(1)).toBe(false);
  expect(shareLeft(2)).toBe(true);
});

it('leaves the frames after a press alone', async () => {
  const { shareLeft, press, wait } = await share();
  press();
  expect(shareLeft(1)).toBe(false);
  wait(200);
  expect(shareLeft(2)).toBe(true);
});

it('gives more in a long frame, and no more than a little', async () => {
  const { shareLeft, take, wait } = await share();
  shareLeft(1);
  wait(200);
  expect(shareLeft(2)).toBe(true);
  take(20);
  expect(shareLeft(2)).toBe(true);
  take(5);
  expect(shareLeft(2)).toBe(false);
  wait(5000);
  shareLeft(3);
  take(41);
  expect(shareLeft(3)).toBe(false);
});
