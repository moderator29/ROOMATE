import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const DAY_MS = 86_400_000;
const NOON = Date.UTC(2026, 11, 14, 12, 0);

/** Whether this build has accounts, and everything it asked their database for. */
let accounts = true;
const asked: string[] = [];
let saved = new Map<string, string>();

vi.mock('../lib/supabase.ts', () => ({
  get accountsConfigured() {
    return accounts;
  },
  supabase: () => ({
    rpc: (name: string) => {
      asked.push(name);
      return Promise.resolve({ data: null, error: { code: 'PGRST202' } });
    },
    from: (table: string) => {
      asked.push(table);
      return {
        select: () => ({ maybeSingle: () => Promise.resolve({ data: null, error: null }) }),
      };
    },
  }),
}));

/** The game opened afresh on the same phone. */
async function open() {
  vi.resetModules();
  const { useSession } = await import('../auth/session.ts');
  const { useDailyStreak, deviceDay, deviceMinute } = await import('./dailyStreak.ts');
  const signIn = (id: string): void => {
    const player = { id, email: '', username: id, displayName: id, raccoon: null };
    useSession.setState({ status: 'signedIn', player });
  };
  const signOut = (): void => {
    useSession.setState({ status: 'guest', player: null });
  };
  return { now: () => useDailyStreak.getState(), signIn, signOut, deviceDay, deviceMinute };
}

type Game = Awaited<ReturnType<typeof open>>;

/** Finishes a day in the flat on each of this many days. */
function play(game: Game, days: number): void {
  for (let i = 0; i < days; i += 1) {
    game.now().keep();
    vi.setSystemTime(Date.now() + DAY_MS);
  }
}

function today(game: Game): number {
  return game.deviceDay(Date.now(), new Date().getTimezoneOffset());
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOON });
  accounts = true;
  asked.length = 0;
  saved = new Map();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    },
  });
});

describe('days played, where there are accounts', () => {
  it('asks the old streak nothing, and shows nothing, until the server has a count', async () => {
    saved.set('roomate.streak.v1', JSON.stringify({ current: 9, best: 9, lastDay: 20_000 }));
    const game = await open();
    for (const who of ['guest', 'maple']) {
      if (who !== 'guest') game.signIn(who);
      play(game, 4);
      await Promise.resolve();
      expect(game.now().shows, who).toBe(false);
      expect(game.now().streak, who).toEqual({ days: 0, lastDay: -1 });
      expect(game.now().milestones, who).toEqual([]);
    }
    expect(asked).toEqual([]);
    expect(saved.size).toBe(0);
  });

  it("shows the server's count, and a card when a day takes it to a milepost", async () => {
    const game = await open();
    game.signIn('maple');
    game.now().serverSays({ played: 6, today: false });
    expect(game.now()).toMatchObject({ shows: true, sync: 'synced', milestones: [], keptSeq: 0 });
    expect(game.now().streak).toEqual({ days: 6, lastDay: today(game) - 1 });
    game.now().serverSays({ played: 7, today: true });
    game.now().serverSays({ played: 7, today: true });
    expect(game.now().streak).toEqual({ days: 7, lastDay: today(game) });
    expect(game.now().milestones).toEqual([{ days: 7 }]);
    expect(game.now().keptSeq).toBe(1);
  });

  it('leaves no figure on the phone or the screen for whoever is next', async () => {
    const game = await open();
    game.signIn('maple');
    game.now().serverSays({ played: 30, today: true });
    expect(saved.size).toBe(0);
    game.signOut();
    expect(game.now()).toMatchObject({ shows: false, streak: { days: 0, lastDay: -1 } });
    game.signIn('maple');
    game.now().serverSays({ played: 30, today: true });
    game.signIn('scrapper');
    expect(game.now().shows).toBe(false);
    /* A first answer is what he already had, not a day just reached. */
    game.now().serverSays({ played: 30, today: true });
    expect(game.now().milestones).toEqual([]);
  });
});

describe('days played, in a build with no accounts', () => {
  beforeEach(() => {
    accounts = false;
  });

  it('counts a day once on the device, and never falls', async () => {
    const game = await open();
    expect(game.now().shows).toBe(true);
    game.now().keep();
    game.now().keep();
    expect(game.now().keptSeq).toBe(1);
    vi.setSystemTime(NOON + 400 * DAY_MS);
    game.now().keep();
    expect(game.now().streak.days).toBe(2);
    expect((await open()).now().streak.days).toBe(2);
    expect(asked).toEqual([]);
  });

  it('starts from the larger number an old save held', async () => {
    saved.set('roomate.streak.v1', JSON.stringify({ current: 2, best: 9, lastDay: 19_000 }));
    expect((await open()).now().streak).toEqual({ days: 9, lastDay: 19_000 });
  });

  it('shows each milepost once', async () => {
    const game = await open();
    play(game, 5);
    expect(game.now().milestones).toEqual([{ days: 3 }]);
    game.now().dismissMilestone();
    expect(game.now().milestones).toEqual([]);
  });

  it('counts days the way the server does', async () => {
    const { deviceDay, deviceMinute } = await open();
    const day = Math.floor(NOON / DAY_MS);
    expect(deviceDay(NOON, 0)).toBe(day);
    /* getTimezoneOffset() is minutes west: -780 is thirteen hours east, past midnight. */
    expect(deviceDay(NOON, -780)).toBe(day + 1);
    expect(deviceMinute(NOON, 0)).toBe(12 * 60);
  });
});

describe('the screens that could draw it', () => {
  /** What the chip, the profile and the front door open with. */
  async function drawn(): Promise<string> {
    await open();
    const { StreakChip } = await import('../hud/streak/StreakChip.tsx');
    const { ProfileScreen } = await import('../screens/ProfileScreen.tsx');
    const { DaysCard } = await import('../welcome/DaysCard.tsx');
    const all: ReactElement[] = [
      createElement(StreakChip),
      createElement(ProfileScreen),
      createElement(DaysCard, { lines: ['9 so far'] }),
    ];
    return all.map((one) => renderToStaticMarkup(one)).join('');
  }
  const PLACES = ['streak-chip', 'profile-streak', 'front-days'];
  const OLD = JSON.stringify({ current: 9, best: 9, lastDay: 19_000 });

  it('draw none while the server has no count', async () => {
    saved.set('roomate.streak.v1', OLD);
    const page = await drawn();
    expect(page).toContain('profile');
    for (const place of PLACES) expect(page).not.toContain(place);
  }, 30_000);

  it('draw it on all three where the device counts', async () => {
    accounts = false;
    saved.set('roomate.streak.v1', OLD);
    const page = await drawn();
    for (const place of PLACES) expect(page).toContain(place);
  }, 30_000);
});
