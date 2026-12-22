import { beforeEach, describe, expect, it, vi } from 'vitest';

const DAY_MS = 86_400_000;
const NOON = Date.UTC(2026, 11, 14, 12, 0);
const TODAY = Math.floor(NOON / DAY_MS);

/** Whether this build has accounts, and what its server says of each. */
let accounts = true;
let rows: Record<string, { current: number; best: number; last_day: number }> = {};
let down: 'no' | 'refused' | 'offline' = 'no';
let asked = '';
/** What keep_streak_day answers: missing, until a test puts it there. */
let answer: { data: unknown; error: unknown };
const called: string[] = [];
let saved = new Map<string, string>();

vi.mock('../lib/supabase.ts', () => ({
  get accountsConfigured() {
    return accounts;
  },
  supabase: () =>
    accounts
      ? {
          rpc: (name: string) => {
            called.push(name);
            if (down === 'offline') return Promise.reject(new Error('offline'));
            return Promise.resolve(answer);
          },
          from: () => ({
            select: () => ({
              maybeSingle: () =>
                down === 'offline'
                  ? Promise.reject(new Error('offline'))
                  : Promise.resolve(
                      down === 'refused'
                        ? { data: null, error: { code: 'PGRST205' } }
                        : { data: rows[asked] ?? null, error: null },
                    ),
            }),
          }),
        }
      : null,
}));

/** The game opened afresh on the same phone. */
async function open() {
  vi.resetModules();
  const { useSession } = await import('../auth/session.ts');
  const { serverCounted } = await import('../lib/streak.ts');
  const { useDailyStreak, deviceDay, deviceMinute } = await import('./dailyStreak.ts');
  const signIn = async (id: string): Promise<void> => {
    asked = id;
    const player = { id, email: '', username: id, displayName: id, raccoon: null };
    useSession.setState({ status: 'signedIn', player });
    await useDailyStreak.getState().refresh();
  };
  const signOut = (): void => {
    useSession.setState({ status: 'guest', player: null });
  };
  const now = () => useDailyStreak.getState();
  return { now, signIn, signOut, serverCounted, deviceDay, deviceMinute };
}

/** Finishes a day in the flat on each of this many days. */
async function play(game: Awaited<ReturnType<typeof open>>, days: number): Promise<void> {
  for (let i = 0; i < days; i += 1) {
    await game.now().keep();
    vi.setSystemTime(Date.now() + DAY_MS);
  }
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOON });
  [accounts, down, rows, asked] = [true, 'no', {}, ''];
  answer = { data: null, error: { code: 'PGRST202' } };
  called.length = 0;
  saved = new Map();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    },
  });
});

describe('days played, signed in', () => {
  it("shows the server's figure and never one the device counted", async () => {
    const game = await open();
    rows['maple'] = { current: 4, best: 11, last_day: TODAY - 1 };
    await game.signIn('maple');
    expect(game.now().streak).toEqual({ days: 11, lastDay: TODAY - 1 });
    expect(game.now().sync).toBe('synced');
    /* The function is not there: no day is made up for it. */
    await play(game, 5);
    expect(game.now().streak.days).toBe(11);
    expect(game.now().milestones).toEqual([]);
  });

  it('asks the database once for a finished day while the game server has no count', async () => {
    const game = await open();
    rows['maple'] = { current: 6, best: 6, last_day: TODAY - 1 };
    await game.signIn('maple');
    expect(called).toEqual([]);
    const paid = [{ days: 7, rewardMinor: 4_000, ledgerId: 77 }];
    answer = { data: { current: 7, best: 7, lastDay: TODAY, kept: true, paid }, error: null };
    await game.now().keep();
    expect(called).toEqual(['keep_streak_day']);
    expect(game.now().streak).toEqual({ days: 7, lastDay: TODAY });
    expect(game.now().keptSeq).toBe(1);
    /* What it says of a payment goes no further. */
    expect(game.now().milestones).toEqual([{ days: 7 }]);
  });

  it("does not ask it at all once the game server's own count is there", async () => {
    const game = await open();
    rows['maple'] = { current: 6, best: 6, last_day: TODAY };
    await game.signIn('maple');
    const today = game.deviceDay(NOON, new Date(NOON).getTimezoneOffset());
    game.serverCounted({ played: 41, today: true });
    await game.now().refresh();
    await game.now().keep();
    expect(called).toEqual([]);
    expect(game.now().streak).toEqual({ days: 41, lastDay: today });
    game.serverCounted({ played: 41, today: false });
    await game.now().refresh();
    expect(game.now().streak).toEqual({ days: 41, lastDay: today - 1 });
    /* An answer without the field: as before, the database counts. */
    game.serverCounted(null);
    await game.now().keep();
    expect(called).toEqual(['keep_streak_day']);
  });

  it('never shows one account the figure of another on the same phone', async () => {
    rows = { maple: { current: 30, best: 30, last_day: TODAY } };
    const game = await open();
    await game.signIn('maple');
    expect(game.now().streak.days).toBe(30);
    game.signOut();
    expect(game.now().streak.lastDay).toBe(-1);
    await game.signIn('scrapper');
    expect(game.now().streak).toEqual({ days: 0, lastDay: -1 });
    rows['scrapper'] = { current: 2, best: 2, last_day: TODAY };
    await game.now().refresh();
    expect(game.now().streak.days).toBe(2);
  });

  it('leaves no figure on the phone or the screen after signing out', async () => {
    rows['maple'] = { current: 30, best: 30, last_day: TODAY };
    const game = await open();
    await game.signIn('maple');
    expect([...saved.values()].join()).toContain('30');
    game.signOut();
    expect(saved.size).toBe(0);
    expect(game.now().streak).toEqual({ days: 0, lastDay: -1 });
    /* Nor when he was signed out while the game was shut. */
    await game.signIn('maple');
    const later = await open();
    later.signOut();
    expect(saved.size).toBe(0);
  });

  it('keeps his last figure with no answer, marked, with no error and no noise', async () => {
    const noise = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    rows['maple'] = { current: 6, best: 6, last_day: TODAY };
    await (await open()).signIn('maple');
    for (const how of ['refused', 'offline'] as const) {
      down = how;
      const again = await open();
      await again.signIn('maple');
      expect(again.now().streak.days).toBe(6);
      expect(again.now().sync).toBe('unsynced');
    }
    for (const said of noise) expect(said).not.toHaveBeenCalled();
  });

  it('gives the old single count to the first account signed in, once', async () => {
    const old = JSON.stringify({ current: 2, best: 9, lastDay: 19_000, restWeek: -1 });
    saved.set('roomate.streak.v1', old);
    down = 'offline';
    const game = await open();
    await game.signIn('maple');
    expect(game.now().streak).toEqual({ days: 9, lastDay: 19_000 });
    game.signOut();
    await game.signIn('scrapper');
    expect(game.now().streak.days).toBe(0);
  });
});

describe('days played, as a guest', () => {
  it('shows no count and no card where there are accounts, and drops the old one', async () => {
    saved.set('roomate.streak.v1', JSON.stringify({ current: 9, best: 9, lastDay: 1 }));
    const game = await open();
    game.signOut();
    await play(game, 4);
    expect(game.now().streak.lastDay).toBe(-1);
    expect(game.now().milestones).toEqual([]);
    expect(saved.has('roomate.streak.v1')).toBe(false);
  });
});

describe('days played, in a build with no accounts', () => {
  beforeEach(() => {
    accounts = false;
  });

  it('counts a day once on the device, and never falls', async () => {
    const game = await open();
    await game.now().keep();
    await game.now().keep();
    expect(game.now().keptSeq).toBe(1);
    vi.setSystemTime(NOON + 400 * DAY_MS);
    await game.now().keep();
    expect(game.now().streak.days).toBe(2);
    expect((await open()).now().streak.days).toBe(2);
  });

  it('shows each milepost once', async () => {
    const game = await open();
    await play(game, 5);
    expect(game.now().milestones).toEqual([{ days: 3 }]);
    game.now().dismissMilestone();
    expect(game.now().milestones).toEqual([]);
  });

  it('counts days the way the database does', async () => {
    const { deviceDay, deviceMinute } = await open();
    expect(deviceDay(NOON, 0)).toBe(TODAY);
    /* getTimezoneOffset() is minutes west: -780 is thirteen hours east, past midnight. */
    expect(deviceDay(NOON, -780)).toBe(TODAY + 1);
    expect(deviceMinute(NOON, 0)).toBe(12 * 60);
  });
});
