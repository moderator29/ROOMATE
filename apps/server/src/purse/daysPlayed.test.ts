/**
 * Real days played, counted by the server and kept with the purse, and the
 * prizes at the mileposts: once each for ever, on the server's own clock.
 */

import { describe, expect, it, vi } from 'vitest';
import { DAILY_STREAK, PLAYED, PURSE } from '@roomate/content';
import { STARTER_PURSE_RULES, type DaysBefore } from '@roomate/sim';
import { Purse } from './service.js';
import { MemoryPurseStore } from './store.js';

const NOON = Date.parse('2026-12-22T12:00:00Z');
const DAY = 86_400_000;
const MINUTE = PLAYED.sayEverySeconds * 1000;
const TODAY = Math.floor(NOON / DAY);
const ACCOUNT = 'u_7d444840-9dc0-11d1-b245-5ffdce74fad2';

function open(
  options: { serverCoins?: boolean; daysBefore?: () => Promise<DaysBefore | null> } = {},
): { purse: Purse; at: (now: number) => void } {
  let now = NOON;
  const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, () => now, {
    serverCoins: true,
    ...options,
  });
  return { purse, at: (next) => (now = next) };
}

async function sitThere(
  { purse, at }: ReturnType<typeof open>,
  playerId: string,
  day: number,
): Promise<void> {
  for (let minute = 0; minute <= PLAYED.minutesForADay; minute += 1) {
    at(NOON + day * DAY + minute * MINUTE);
    await purse.minute(playerId);
  }
}

const shift = (intentId: string) =>
  ({ intentId, kind: 'earn', what: { type: 'shift', id: 'hall-porter' } }) as const;

describe('days played', () => {
  it('a guest starts at nought, and a shift the server settles is a day at once', async () => {
    const { purse } = open();
    const { playerId } = await purse.openGuest();
    expect(await purse.view(playerId)).toMatchObject({ days: { played: 0, today: false } });
    await purse.intent(playerId, shift('press-0001'));
    expect((await purse.view(playerId)).days).toEqual({ played: 1, today: true });
    await purse.intent(playerId, shift('press-0002'));
    expect((await purse.view(playerId)).days?.played).toBe(1);
  });

  it('ten minutes there is a day; asking faster is not', async () => {
    const game = open();
    const { playerId } = await game.purse.openGuest();
    for (let n = 0; n < 500; n += 1) await game.purse.minute(playerId);
    expect((await game.purse.view(playerId)).days?.played).toBe(0);
    await sitThere(game, playerId, 0);
    expect((await game.purse.view(playerId)).days).toEqual({ played: 1, today: true });
  });

  it('pays each milepost once, for ever, and nothing for a day between', async () => {
    const game = open();
    const { playerId } = await game.purse.openGuest();
    for (let day = 0; day < 8; day += 1) await sitThere(game, playerId, day);
    const view = await game.purse.view(playerId);
    const prizes = view.entries.filter((entry) => entry.type === 'played');
    expect(prizes.map((entry) => [entry.id, entry.intentId]).reverse()).toEqual([
      ['3', 'played:3'],
      ['7', 'played:7'],
    ]);
    const [three, seven] = DAILY_STREAK.milestones;
    expect(view.balanceMinor).toBe(
      PURSE.start + (three?.rewardMinor ?? 0) + (seven?.rewardMinor ?? 0),
    );
  });

  it('a prize that comes with a wage is in the balance the answer states', async () => {
    const game = open();
    const { playerId } = await game.purse.openGuest();
    for (let day = 0; day < 2; day += 1) await sitThere(game, playerId, day);
    game.at(NOON + 2 * DAY);
    const answer = await game.purse.intent(playerId, shift('press-0001'));
    expect(answer.balanceMinor).toBe((await game.purse.view(playerId)).balanceMinor);
    expect((await game.purse.view(playerId)).entries[0]?.intentId).toBe('played:3');
  });

  it('counts and pays nothing while the switch is off, and says so', async () => {
    const game = open({ serverCoins: false });
    const { playerId } = await game.purse.openGuest();
    for (let day = 0; day < 4; day += 1) await sitThere(game, playerId, day);
    expect(await game.purse.view(playerId)).toMatchObject({
      balanceMinor: PURSE.start,
      pays: [],
      days: { played: 4, today: true },
    });
  });

  it('says what it pays by name', async () => {
    const { purse } = open();
    const { playerId } = await purse.openGuest();
    expect((await purse.view(playerId)).pays).toEqual(['work', 'days-played']);
  });
});

describe('an account with a count from before', () => {
  it('is told no number until the old one is read, and then never a lower one', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let answers = false;
    const daysBefore = vi.fn(() =>
      answers
        ? Promise.resolve({ days: 45, lastDay: TODAY })
        : Promise.reject(new Error('no such function')),
    );
    const game = open({ daysBefore });
    await sitThere(game, ACCOUNT, 0);
    await sitThere(game, ACCOUNT, 1);
    expect(await game.purse.view(ACCOUNT)).not.toHaveProperty('days');
    // It is not asked for again at every step.
    expect(daysBefore.mock.calls.length).toBeLessThan(10);

    answers = true;
    game.at(NOON + 1 * DAY + 60 * MINUTE);
    // Forty-five, and the one day after its last: today's is in both.
    expect((await game.purse.view(ACCOUNT)).days).toEqual({ played: 46, today: true });
    // The purse never paid the mileposts behind him, so it does, once, in one write.
    const paid = await game.purse.view(ACCOUNT);
    expect(
      paid.entries.filter((entry) => entry.type === 'played').map((entry) => entry.id),
    ).toEqual(['30', '14', '7', '3']);
    const asked = daysBefore.mock.calls.length;
    expect((await game.purse.view(ACCOUNT)).balanceMinor).toBe(paid.balanceMinor);
    expect(daysBefore.mock.calls.length).toBe(asked);
    error.mockRestore();
  });

  it('one the old count never knew starts at nought', async () => {
    const { purse } = open({ daysBefore: () => Promise.resolve(null) });
    expect((await purse.view(ACCOUNT)).days).toEqual({ played: 0, today: false });
  });

  it('with no way to read it, is never told a number', async () => {
    const { purse } = open();
    expect(await purse.view(ACCOUNT)).not.toHaveProperty('days');
  });

  it('a visit has no days', async () => {
    const { purse } = open();
    const visit = await purse.openVisit('abc');
    expect(purse.show(visit)).not.toHaveProperty('days');
  });
});
