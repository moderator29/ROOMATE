import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { FILM_TURN, turnIsOver, Turns } from './turns.ts';

const free = (lock: string): boolean => {
  try {
    execFileSync('flock', ['-n', lock, 'true']);
    return true;
  } catch {
    return false;
  }
};

it('keeps a young turn for the next shot and gives an old one back', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'roomate-turns-'));
  const lock = join(dir, 'lock');
  const turns = new Turns({ lock, seconds: 60, hardSeconds: 90, rest: 0 });
  try {
    await turns.take();
    await turns.giveAfter(30);
    expect(free(lock)).toBe(false);
    await turns.take();
    await turns.giveAfter(0);
    expect(free(lock)).toBe(true);
  } finally {
    await turns.give();
    rmSync(dir, { recursive: true });
  }
});

it('ends a turn before a frame that may not fit into three minutes', () => {
  expect(FILM_TURN.hardSeconds).toBeLessThan(180);
  expect(turnIsOver(150, [2, 3, 2], FILM_TURN)).toBe(false);
  expect(turnIsOver(171, [2, 3, 2], FILM_TURN)).toBe(true);
  /* The street's first large frame takes half a minute: the next may too. */
  expect(turnIsOver(150, [2, 30, 2], FILM_TURN)).toBe(true);
});
