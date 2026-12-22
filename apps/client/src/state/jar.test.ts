/**
 * The two rules the Jar store owns that nothing in `packages/sim` can check:
 * how a handle is chosen, and how the ledger catches up with a purse that
 * moved behind its back.
 *
 * Everything else about money is the simulation's, and is tested there.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  askAnswers,
  credit,
  ledgerBalances,
  openWallet,
  reviewSend,
  unreached,
  type Wallet,
} from '@roomate/sim';
import { coins, documentById, PAPER_REFUSAL, ROOMMATE_ASKS } from '@roomate/content';
import {
  DEFAULT_HANDLE,
  handleFor,
  housemateHandles,
  parseJar,
  reconcile,
  savedPerDay,
  useJar,
} from './jar.ts';
import { useProfile } from './profile.ts';
import { useNotices } from './notices.ts';

const AT = { day: 3, minuteOfDay: 540 };

describe('the handle a player is paid at', () => {
  it('uses the one they set in the Den', () => {
    expect(handleFor('tinroof', 'Scrapper')).toBe('tinroof');
  });

  it('falls back to their name, lowercased', () => {
    expect(handleFor('', 'Scrapper')).toBe('scrapper');
  });

  it('strips what a username may not hold', () => {
    expect(handleFor('', 'Big Boss!')).toBe('bigboss');
  });

  it('refuses to invent one a transfer could not reach', () => {
    // Two letters is below the wallet's floor, so this must not ship as a
    // handle: a player would be given an address nobody can send to.
    expect(handleFor('', 'Al')).toBe(DEFAULT_HANDLE);
    expect(handleFor('no', '')).toBe(DEFAULT_HANDLE);
  });
});

describe('catching up with the purse', () => {
  const empty = openWallet('scrapper');

  it('writes the first difference as an opening balance', () => {
    const caught = reconcile(empty, coins(320), AT);
    expect(caught.balanceMinor).toBe(coins(320));
    expect(caught.ledger).toHaveLength(1);
    expect(caught.ledger[0]?.note).toBe('Opening balance');
    expect(ledgerBalances(caught)).toBe(true);
  });

  it('writes money that arrived in the flat as one line in', () => {
    const opened = reconcile(empty, coins(320), AT);
    const earned = reconcile(opened, coins(365), AT);
    expect(earned.ledger).toHaveLength(2);
    expect(earned.ledger[1]?.kind).toBe('earn');
    expect(earned.ledger[1]?.amountMinor).toBe(coins(45));
    expect(ledgerBalances(earned)).toBe(true);
  });

  it('writes money that left in the flat as one line out', () => {
    const opened = reconcile(empty, coins(320), AT);
    const spent = reconcile(opened, coins(300), AT);
    expect(spent.ledger[1]?.kind).toBe('spend');
    expect(spent.ledger[1]?.amountMinor).toBe(coins(20));
    expect(spent.balanceMinor).toBe(coins(300));
    expect(ledgerBalances(spent)).toBe(true);
  });

  it('writes each explained movement as its own line, not one lump', () => {
    const opened = reconcile(empty, coins(320), AT);
    const day = reconcile(opened, coins(330), AT, [
      { amountMinor: coins(-12), note: 'At the counter' },
      { amountMinor: coins(22), note: 'Your cut of the day' },
    ]);
    expect(day.ledger.slice(1).map((txn) => txn.note)).toEqual([
      'Your cut of the day',
      'At the counter',
    ]);
    expect(day.balanceMinor).toBe(coins(330));
    expect(ledgerBalances(day)).toBe(true);
  });

  it('falls back to one honest lump when the notes do not add up', () => {
    const opened = reconcile(empty, coins(320), AT);
    const day = reconcile(opened, coins(330), AT, [{ amountMinor: coins(4), note: 'Odd' }]);
    expect(day.ledger).toHaveLength(2);
    expect(day.ledger[1]?.amountMinor).toBe(coins(10));
  });

  it('writes nothing at all when the two already agree', () => {
    const opened = reconcile(empty, coins(320), AT);
    expect(reconcile(opened, coins(320), AT)).toBe(opened);
  });

  it('leaves the wallet alone rather than inventing a fractional entry', () => {
    // A corrupt save could hand over a purse that is not whole minor units.
    // `debit` refuses it, and the wallet must come back untouched.
    const opened = reconcile(empty, coins(320), AT);
    expect(reconcile(opened, coins(320) - 0.5, AT)).toBe(opened);
  });

  it('keeps the ledger adding up over a run of catch-ups', () => {
    let wallet: Wallet = empty;
    for (const purse of [coins(320), coins(365), coins(300), coins(901), coins(12)]) {
      wallet = reconcile(wallet, purse, AT);
    }
    expect(wallet.balanceMinor).toBe(coins(12));
    expect(ledgerBalances(wallet)).toBe(true);
  });

  it('does not take a balance below nought', () => {
    // A purse below zero cannot happen, and if it ever did the Jar must not
    // write a debit the wallet would refuse and then claim it had.
    const opened = reconcile(empty, coins(10), AT);
    expect(reconcile(opened, -coins(5), AT)).toBe(opened);
  });
});

describe('a stored jar that cannot be trusted', () => {
  it('reads a sound one back whole', () => {
    const wallet = credit(openWallet('scrapper'), coins(50), 'earn', 'Chore', AT);
    const ledger = wallet.ok ? wallet.wallet.ledger : [];
    const read = parseJar({
      ledger,
      potMinor: coins(10),
      goals: [],
      nextGoalId: 1,
      requests: [],
      nextRequestId: 1,
      papers: [{ id: 'resident-card', issuedDay: 1 }],
    });
    expect(read.ledger).toHaveLength(1);
    expect(read.potMinor).toBe(coins(10));
  });

  it('costs the player one bad field, not the whole jar', () => {
    const read = parseJar({
      ledger: [],
      potMinor: -5,
      goals: 'not a list',
      nextGoalId: 0,
      requests: [],
      nextRequestId: 1,
      papers: [{ id: 'resident-card', issuedDay: 1 }],
    });
    expect(read.potMinor).toBe(0);
    expect(read.goals).toEqual([]);
    expect(read.papers).toHaveLength(1);
  });

  it('gives a fresh jar back when there is nothing readable at all', () => {
    expect(parseJar('rubbish').papers[0]?.id).toBe('resident-card');
  });
});

describe('a request is paid once', () => {
  it('refuses the second attempt and moves the coins only once', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(500) });
    const jar = useJar.getState();
    jar.reset();
    const opened = reconcile(openWallet('scrapper'), coins(500), AT);
    useJar.setState({
      wallet: opened,
      ledger: [...opened.ledger],
      requests: [
        {
          id: 1,
          from: 'pebble',
          to: 'scrapper',
          amountMinor: coins(40),
          note: 'The taxi',
          day: AT.day,
          minuteOfDay: AT.minuteOfDay,
          status: 'pending',
        },
      ],
      nextRequestId: 2,
    });

    const first = useJar.getState().pay(1, AT);
    expect(first.ok).toBe(true);
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(460));

    const second = useJar.getState().pay(1, AT);
    expect(second.ok).toBe(false);
    expect(second.ok ? '' : second.reason).toBe('This request has already been dealt with.');
    // The refusal is not advice: nothing moved the second time.
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(460));
    expect(ledgerBalances(useJar.getState().wallet)).toBe(true);
  });
});

describe('the rate the Stash fills at', () => {
  it('is nought when nothing has gone in', () => {
    expect(savedPerDay([], 10, 7)).toBe(0);
  });

  it('averages what went in over the window, not what was spent', () => {
    const moves = [
      { day: 8, amountMinor: coins(70) },
      { day: 9, amountMinor: coins(70) },
    ];
    expect(savedPerDay(moves, 10, 7)).toBe(coins(20));
  });

  it('forgets what went in before the window', () => {
    const moves = [
      { day: 1, amountMinor: coins(700) },
      { day: 10, amountMinor: coins(7) },
    ];
    expect(savedPerDay(moves, 10, 7)).toBe(coins(1));
  });

  it('counts a withdrawal against it, and never goes below nought', () => {
    const moves = [
      { day: 9, amountMinor: coins(70) },
      { day: 10, amountMinor: -coins(140) },
    ];
    expect(savedPerDay(moves, 10, 7)).toBe(0);
  });
});

describe('the handle the wallet answers to', () => {
  it('FOLLOWS THE PROFILE INSTEAD OF BEING SAMPLED ONCE AT BOOT', () => {
    /*
     * The store is built when the module is evaluated, so the handle it read
     * then used to be the handle for the whole session. A player who named
     * themselves after that, or changed their handle in the Den, kept a
     * wallet answering to the old one.
     */
    useProfile.setState({ name: 'Scrapper', handle: '' });
    expect(useJar.getState().wallet.username).toBe('scrapper');

    useProfile.setState({ handle: 'nightowl' });
    expect(useJar.getState().wallet.username).toBe('nightowl');
    expect(useJar.getState().savings.username).toBe('nightowl');
  });

  it('LETS THE SELF-SEND STOP FIRE ON A NAME CHOSEN AFTER BOOT', () => {
    // The whole point of following it. With a stale handle the guard
    // compared a player's new name against their old one, saw a stranger,
    // and let the coins leave a purse that nothing credits back.
    useProfile.setState({ name: 'Scrapper', handle: 'nightowl', coinsMinor: coins(500) });
    const wallet = useJar.getState().wallet;
    const review = reviewSend(wallet, 'nightowl', coins(50), 'to me', AT.day);
    expect(review.level).toBe('stop');
    expect(review.findings.map((f) => f.code)).toContain('self');
  });

  it('refuses a name the profile cannot make a handle of', () => {
    useProfile.setState({ name: 'Al', handle: '' });
    expect(useJar.getState().wallet.username).toBe(DEFAULT_HANDLE);
  });
});

describe('a goal can actually be finished', () => {
  it('MARKS A GOAL REACHED, SO IT LEAVES THE OPEN LIST', () => {
    /*
     * Nothing ever called `reachGoal`, so `reachedDay` was never set on any
     * goal — and that is what `unreached` filters on. A finished goal stayed
     * on the Stash and on the Jar card for ever, and the sixth goal was
     * refused with "Finish one of these first".
     */
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper' });
    const jar = useJar.getState();
    jar.reset();
    useJar.setState({ potMinor: coins(300) });
    const opened = useJar.getState().saveFor('A better chair', coins(300), 12);
    expect(opened.ok).toBe(true);

    useJar.getState().reachedGoal(1, 14);
    const goal = useJar.getState().goals.find((g) => g.id === 1);
    expect(goal?.reachedDay).toBe(14);
    expect(unreached(useJar.getState().goals)).toHaveLength(0);
  });

  it('REFUSES TO MARK ONE THE POT HAS NOT COVERED', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper' });
    useJar.getState().reset();
    useJar.setState({ potMinor: coins(10) });
    useJar.getState().saveFor('A better chair', coins(300), 12);

    useJar.getState().reachedGoal(1, 14);
    expect(useJar.getState().goals[0]?.reachedDay).toBeUndefined();
  });

  it('marks it once, so a second press cannot move the day', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper' });
    useJar.getState().reset();
    useJar.setState({ potMinor: coins(300) });
    useJar.getState().saveFor('A better chair', coins(300), 12);

    useJar.getState().reachedGoal(1, 14);
    useJar.getState().reachedGoal(1, 20);
    expect(useJar.getState().goals[0]?.reachedDay).toBe(14);
  });

  it('LEAVES THE COINS IN THE POT: REACHING IS NOT SPENDING', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper' });
    useJar.getState().reset();
    useJar.setState({ potMinor: coins(300) });
    useJar.getState().saveFor('A better chair', coins(300), 12);

    useJar.getState().reachedGoal(1, 14);
    expect(useJar.getState().potMinor).toBe(coins(300));
  });

  it('FREES THE FIFTH SLOT, SO THE STASH STOPS WALLING ITSELF OFF', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper' });
    useJar.getState().reset();
    useJar.setState({ potMinor: coins(500) });
    for (let i = 0; i < 5; i += 1) {
      expect(useJar.getState().saveFor(`Goal ${String(i)}`, coins(1), 12).ok).toBe(true);
    }
    expect(useJar.getState().saveFor('One more', coins(1), 12).ok).toBe(false);

    useJar.getState().reachedGoal(1, 13);
    expect(useJar.getState().saveFor('One more', coins(1), 13).ok).toBe(true);
  });
});

describe('a keyed earning is paid once, across reloads', () => {
  it('pays the key once, keeps it in the save, and pays nothing after two reloads', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: 0 });
    useJar.getState().reset();
    const first = useJar.getState().earnOnce('story:m1', coins(25), 'Story', AT);
    expect(first.ok && first.txn !== null).toBe(true);

    for (let reload = 0; reload < 2; reload += 1) {
      const saved = parseJar(JSON.parse(JSON.stringify(useJar.getState())) as unknown);
      expect(saved.settledKeys).toEqual(['story:m1']);
      useJar.setState({ settledKeys: saved.settledKeys });
      const again = useJar.getState().earnOnce('story:m1', coins(25), 'Story', AT);
      expect(again).toEqual({ ok: true, txn: null });
    }
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(25));
    expect(useProfile.getState().coinsMinor).toBe(coins(25));
  });

  it('reads an older save with no keys as none paid', () => {
    expect(parseJar({ ledger: [] }).settledKeys).toEqual([]);
  });
});

describe('roommates ask for money', () => {
  const CAST = ['boss', 'billpayer', 'freeloader', 'bosslady'];

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('asks for nothing in a build where Coin cannot be sent', () => {
    vi.stubEnv('VITE_SEND_COIN', '');
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: 0 });
    useJar.getState().reset();
    for (let day = 1; day <= 40; day += 1) {
      useJar.getState().hearRoommates('flat-3b', CAST, 'boss', { day, minuteOfDay: 0 });
    }
    expect(useJar.getState().requests).toEqual([]);
  });

  it('adds at most one ask a day, the same one on a second call, and lapses old ones', () => {
    vi.stubEnv('VITE_SEND_COIN', '1');
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: 0 });
    useJar.getState().reset();
    let asked = 0;
    for (let day = 1; day <= 40; day += 1) {
      const before = useJar.getState().requests.length;
      useJar.getState().hearRoommates('flat-3b', CAST, 'boss', { day, minuteOfDay: 0 });
      useJar.getState().hearRoommates('flat-3b', CAST, 'boss', { day, minuteOfDay: 5 });
      const added = useJar.getState().requests.length - before;
      expect(added).toBeLessThanOrEqual(1);
      asked += added;
    }
    expect(asked).toBeGreaterThan(0);
    const requests = useJar.getState().requests;
    expect(requests.every((r) => r.to === 'scrapper' && r.from !== 'boss')).toBe(true);
    const stale = requests.filter((r) => r.status === 'pending' && 40 - r.day > 3);
    expect(stale).toEqual([]);
  });
});

describe('Send reaches only the flat', () => {
  it('refuses a handle outside the flat and moves nothing', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(500) });
    useJar.getState().reset();
    const opened = reconcile(openWallet('scrapper'), coins(500), AT);
    useJar.setState({ wallet: opened, ledger: [...opened.ledger] });
    const sent = useJar.getState().send('tinroof', coins(10), 'Pizza', AT, 'send:t1');
    expect(sent.ok).toBe(false);
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(500));
  });

  it('sends to a roommate once per key', () => {
    useProfile.setState({
      name: 'Scrapper',
      handle: 'scrapper',
      characterId: 'boss',
      coinsMinor: coins(500),
    });
    useJar.getState().reset();
    const opened = reconcile(openWallet('scrapper'), coins(500), AT);
    useJar.setState({ wallet: opened, ledger: [...opened.ledger] });
    const mate = housemateHandles('boss')[0] ?? '';
    expect(useJar.getState().send(mate, coins(10), 'Pizza', AT, 'send:t3').ok).toBe(true);
    expect(useJar.getState().send(mate, coins(10), 'Pizza', AT, 'send:t3').ok).toBe(false);
    expect(useProfile.getState().coinsMinor).toBeLessThan(coins(500));
    expect(ledgerBalances(useJar.getState().wallet)).toBe(true);
  });
});

describe("a roommate's ask is answered", () => {
  it('paying it gets a line back, turning it down gets another, and the bond reads both', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(100) });
    useJar.getState().reset();
    useNotices.getState().reset();
    const opened = reconcile(openWallet('scrapper'), coins(100), AT);
    const ask = (id: number) => ({
      id,
      from: 'freeloader',
      to: 'scrapper',
      amountMinor: coins(10),
      note: 'Snacks. Emergency snacks.',
      day: AT.day,
      minuteOfDay: 0,
      status: 'pending' as const,
    });
    useJar.setState({
      wallet: opened,
      ledger: [...opened.ledger],
      requests: [ask(1), ask(2)],
      nextRequestId: 3,
    });
    expect(useJar.getState().pay(1, AT).ok).toBe(true);
    useJar.getState().decline(2);
    const lines = useNotices.getState().items.map((item) => item.text);
    expect(lines).toHaveLength(2);
    const said = lines.map((line) => line.slice(line.indexOf(': ') + 2));
    const book = ROOMMATE_ASKS.byRoommate.freeloader;
    expect(said.some((line) => (book.thanks as readonly string[]).includes(line))).toBe(true);
    expect(said.some((line) => (book.huff as readonly string[]).includes(line))).toBe(true);
    expect(askAnswers(useJar.getState().requests, 'freeloader')).toEqual({
      paid: 1,
      turnedDown: 1,
    });
  });
});

describe('applying for a paper', () => {
  it('takes the fee once and issues the paper in the same write', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(500) });
    useJar.getState().reset();
    const fee = documentById('work-permit')?.feeMinor ?? 0;

    const first = useJar.getState().applyFor('work-permit', AT);
    expect(first.ok).toBe(true);
    expect(useJar.getState().papers).toContainEqual({ id: 'work-permit', issuedDay: AT.day });
    expect(useProfile.getState().coinsMinor).toBe(coins(500) - fee);
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(500) - fee);

    const again = useJar.getState().applyFor('work-permit', AT);
    expect(again).toEqual({ ok: false, reason: PAPER_REFUSAL.held });
    expect(useProfile.getState().coinsMinor).toBe(coins(500) - fee);
  });

  it('issues nothing when the purse cannot pay', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(10) });
    useJar.getState().reset();
    expect(useJar.getState().applyFor('work-permit', AT).ok).toBe(false);
    expect(useJar.getState().papers.some((paper) => paper.id === 'work-permit')).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(coins(10));
  });
});
