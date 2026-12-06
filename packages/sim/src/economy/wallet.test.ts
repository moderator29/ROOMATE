import { describe, expect, it } from 'vitest';
import {
  WALLET_REFUSAL,
  canAfford,
  credit,
  debit,
  historyOfKind,
  historyWith,
  history,
  isUsername,
  ledgerBalances,
  normaliseUsername,
  openWallet,
  transfer,
  type Wallet,
} from './wallet.js';
import { totals } from './history.js';

const AT = { day: 3, minuteOfDay: 540 };

/** A wallet with money in it, for tests that are not about opening one. */
function funded(name: string, minor: number): Wallet {
  return openWallet(name, minor, AT);
}

describe('opening a wallet', () => {
  it('starts empty with no history', () => {
    const w = openWallet('pebble');
    expect(w.balanceMinor).toBe(0);
    expect(w.ledger).toEqual([]);
  });

  it('writes the opening balance into the ledger rather than assuming it', () => {
    const w = openWallet('pebble', 5_000, AT);
    expect(w.balanceMinor).toBe(5_000);
    expect(w.ledger).toHaveLength(1);
    expect(w.ledger[0]?.note).toBe('Opening balance');
    expect(ledgerBalances(w)).toBe(true);
  });

  it('normalises the username, so case and spaces cannot split a person in two', () => {
    expect(openWallet('  Pebble  ').username).toBe('pebble');
    expect(normaliseUsername('Pebble')).toBe('pebble');
  });
});

describe('what counts as a username', () => {
  it('accepts ordinary names', () => {
    expect(isUsername('pebble')).toBe(true);
    expect(isUsername('tinroof')).toBe(true);
    expect(isUsername('raccoon-99')).toBe(true);
  });

  it('refuses names that would break an address', () => {
    expect(isUsername('ab')).toBe(false); // too short
    expect(isUsername('a'.repeat(21))).toBe(false); // too long
    expect(isUsername('_leading')).toBe(false);
    expect(isUsername('has space')).toBe(false);
    expect(isUsername('')).toBe(false);
  });
});

describe('money in and out', () => {
  it('credits and debits, and records the balance after each', () => {
    const a = credit(openWallet('pebble'), 1_000, 'earn', 'Chores', AT);
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    const b = debit(a.wallet, 250, 'spend', 'Instant noodles', AT);
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    expect(b.wallet.balanceMinor).toBe(750);
    expect(b.wallet.ledger.map((t) => t.balanceAfter)).toEqual([1_000, 750]);
    expect(ledgerBalances(b.wallet)).toBe(true);
  });

  it('never lets a balance go negative', () => {
    const w = funded('pebble', 100);
    const r = debit(w, 101);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe(WALLET_REFUSAL.short);
  });

  it('refuses nonsense amounts', () => {
    const w = funded('pebble', 1_000);
    expect(debit(w, 0).ok).toBe(false);
    expect(debit(w, -5).ok).toBe(false);
    expect(debit(w, 1.5).ok).toBe(false);
    expect(credit(w, Number.NaN).ok).toBe(false);
    expect(credit(w, Number.POSITIVE_INFINITY).ok).toBe(false);
  });

  it('refuses in words, never a code', () => {
    const r = debit(funded('pebble', 0), 10);
    if (r.ok) return;
    expect(r.reason).toMatch(/[a-z]/);
    expect(r.reason).not.toMatch(/_|ERR|[0-9]{3}/);
  });

  it('numbers entries from one, in order, without randomness', () => {
    let w = funded('pebble', 1_000);
    for (let i = 0; i < 5; i += 1) {
      const r = debit(w, 10, 'spend', `Thing ${String(i)}`, AT);
      if (!r.ok) throw new Error('should have gone through');
      w = r.wallet;
    }
    expect(w.ledger.map((t) => t.id)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('leaves the wallet it was given untouched', () => {
    const before = funded('pebble', 1_000);
    const copy = { ...before, ledger: [...before.ledger] };
    credit(before, 500);
    debit(before, 500);
    expect(before).toEqual(copy);
  });

  it('says whether something is affordable without moving anything', () => {
    const w = funded('pebble', 500);
    expect(canAfford(w, 500)).toBe(true);
    expect(canAfford(w, 501)).toBe(false);
    expect(canAfford(w, -1)).toBe(false);
    expect(w.ledger).toHaveLength(1);
  });
});

describe('sending coins to another player', () => {
  it('moves money from one wallet to the other', () => {
    const pebble = funded('pebble', 1_000);
    const tin = funded('tinroof', 200);
    const r = transfer(pebble, tin, 300, 'For the pizza', AT);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.from.balanceMinor).toBe(700);
    expect(r.to.balanceMinor).toBe(500);
  });

  it('CONSERVES MONEY: the two sides always sum to what they started with', () => {
    // The invariant the whole file exists to protect. A transfer that debits
    // without crediting would quietly destroy a player's coins.
    const pebble = funded('pebble', 1_000);
    const tin = funded('tinroof', 200);
    const before = pebble.balanceMinor + tin.balanceMinor;
    for (const amount of [1, 2, 99, 300, 1_000]) {
      const r = transfer(pebble, tin, amount, 'test', AT);
      if (!r.ok) continue;
      expect(r.from.balanceMinor + r.to.balanceMinor).toBe(before);
      expect(ledgerBalances(r.from)).toBe(true);
      expect(ledgerBalances(r.to)).toBe(true);
    }
  });

  it('leaves the sender untouched when it is refused', () => {
    const pebble = funded('pebble', 100);
    const tin = funded('tinroof', 0);
    const r = transfer(pebble, tin, 500, 'too much', AT);
    expect(r.ok).toBe(false);
    expect(pebble.balanceMinor).toBe(100);
    expect(tin.balanceMinor).toBe(0);
  });

  it('refuses sending to yourself', () => {
    const pebble = funded('pebble', 1_000);
    const r = transfer(pebble, openWallet('Pebble'), 10, '', AT);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe(WALLET_REFUSAL.toSelf);
  });

  it('writes both names into both ledgers, so each side can see who', () => {
    const r = transfer(funded('pebble', 1_000), funded('tinroof', 0), 300, 'Rent share', AT);
    if (!r.ok) return;
    const out = r.from.ledger.at(-1);
    const inbound = r.to.ledger.at(-1);
    expect(out?.kind).toBe('transfer-out');
    expect(out?.counterparty).toBe('tinroof');
    expect(inbound?.kind).toBe('transfer-in');
    expect(inbound?.counterparty).toBe('pebble');
    expect(inbound?.note).toBe('Rent share');
  });
});

describe('the history screen', () => {
  it('reads newest first, and can be capped', () => {
    let w = funded('pebble', 1_000);
    for (const note of ['One', 'Two', 'Three']) {
      const r = debit(w, 10, 'spend', note, AT);
      if (!r.ok) throw new Error('should have gone through');
      w = r.wallet;
    }
    expect(history(w).map((t) => t.note)).toEqual(['Three', 'Two', 'One', 'Opening balance']);
    expect(history(w, 2)).toHaveLength(2);
  });

  it('filters by kind and by who', () => {
    const r = transfer(funded('pebble', 5_000), funded('tinroof', 0), 300, 'Pizza', AT);
    if (!r.ok) return;
    const rent = debit(r.from, 1_000, 'rent', 'Rent, week 2', AT);
    if (!rent.ok) return;
    expect(historyOfKind(rent.wallet, 'rent')).toHaveLength(1);
    expect(historyWith(rent.wallet, 'TINROOF')).toHaveLength(1);
    expect(historyWith(rent.wallet, 'nobody')).toHaveLength(0);
  });

  it('adds up what came in and what went out', () => {
    const w = funded('pebble', 1_000);
    const spent = debit(w, 250, 'spend', 'Noodles', AT);
    if (!spent.ok) return;
    expect(totals(spent.wallet.ledger)).toMatchObject({ inMinor: 1_000, outMinor: 250 });
  });
});

describe('auditing a wallet that arrived from somewhere else', () => {
  it('catches a balance that disagrees with its own history', () => {
    const honest = funded('pebble', 1_000);
    expect(ledgerBalances(honest)).toBe(true);
    const tampered: Wallet = { ...honest, balanceMinor: 999_999 };
    expect(ledgerBalances(tampered)).toBe(false);
  });

  it('catches an edited entry', () => {
    const w = funded('pebble', 1_000);
    const first = w.ledger[0];
    if (first === undefined) throw new Error('needs an entry');
    const tampered: Wallet = { ...w, ledger: [{ ...first, amountMinor: 50_000 }] };
    expect(ledgerBalances(tampered)).toBe(false);
  });
});
