import { describe, expect, it } from 'vitest';
import { CAP, canSend, editsApart, lookalikeContact, reviewSend } from './safety.js';
import { SEND_GUARD } from '@roomate/content';
import { contacts } from './history.js';
import { openWallet, transfer, type Wallet } from './wallet.js';

const AT = { day: 4, minuteOfDay: 600 };

/** A wallet that has dealt with `tinroof` before, and holds plenty. */
function known(amount = 200_000): Wallet {
  const sent = transfer(openWallet('pebble', amount, AT), openWallet('tinroof'), 1_000, 'Taxi', AT);
  if (!sent.ok) throw new Error('should have sent');
  return sent.from;
}

function codes(wallet: Wallet, to: string, amount: number, note = 'Rent share'): readonly string[] {
  return reviewSend(wallet, to, amount, note, AT.day).findings.map((f) => f.code);
}

describe('how far apart two names are', () => {
  it('is nothing for the same name', () => {
    expect(editsApart('tinroof', 'tinroof')).toBe(0);
  });

  it('is one for a single swapped character', () => {
    expect(editsApart('tinroof', 'tinr0of')).toBe(1);
  });

  it('gives up early on names that are nothing alike', () => {
    expect(editsApart('tinroof', 'pebble')).toBe(3);
  });
});

describe('the lookalike check', () => {
  it('CATCHES A NAME ONE CHARACTER FROM SOMEONE TRUSTED', () => {
    // The oldest trick there is. If this check fails, a player loses coins
    // to a typo-squatter and has no way to get them back.
    const near = lookalikeContact(contacts(known().ledger), 'tinr0of');
    expect(near?.username).toBe('tinroof');
  });

  it('says nothing about the real name', () => {
    expect(lookalikeContact(contacts(known().ledger), 'tinroof')).toBeUndefined();
  });

  it('says nothing about an unrelated stranger', () => {
    expect(lookalikeContact(contacts(known().ledger), 'hatch')).toBeUndefined();
  });

  it('NEVER ACCUSES A NAME THAT IS ITSELF A CONTACT', () => {
    // With a busier near-miss earlier in the list, the check named the
    // player's actual roommate every time they paid them.
    let wallet = openWallet('pebble', 500_000, AT);
    for (let i = 0; i < 5; i += 1) {
      const sent = transfer(wallet, openWallet('tinroof'), 100, 'Share', AT);
      if (!sent.ok) throw new Error('should have sent');
      wallet = sent.from;
    }
    const other = transfer(wallet, openWallet('tinroofs'), 100, 'Share', AT);
    if (!other.ok) throw new Error('should have sent');

    const list = contacts(other.from.ledger);
    expect(list[0]?.username).toBe('tinroof');
    expect(lookalikeContact(list, 'tinroofs')).toBeUndefined();
    expect(codes(other.from, 'tinroofs', 1_000)).not.toContain('lookalike');
  });

  it('SURVIVES A HANDLE WITH AN ODD CHARACTER IN IT', () => {
    // `editsApart` counted UTF-16 units in one place and code points in
    // another, so a handle holding one wide character threw and took the
    // whole Send sheet down with it.
    const wide = transfer(openWallet('pebble', 9_000, AT), openWallet('a-roof'), 100, 'x', AT);
    if (!wide.ok) throw new Error('should have sent');
    expect(() => editsApart('\u{1F600}roof', 'tinroof')).not.toThrow();
    expect(() => reviewSend(wide.from, 'tinroof', 100, 'x', AT.day)).not.toThrow();
  });

  it('measures two edits as two, and three or more as the cap', () => {
    expect(editsApart('tinroof', 'tinr00f')).toBe(2);
    expect(editsApart('tinroof', 'tin')).toBe(CAP);
  });
});

describe('amounts that are not money', () => {
  it('REFUSES ZERO, A NEGATIVE AND A FRACTION', () => {
    // The guard is the gate before coins leave. If it waves a negative
    // through, a caller that trusts it and writes its own debit pays the
    // sender instead of charging them.
    for (const amount of [0, -5_000, 10.5, Number.NaN]) {
      const review = reviewSend(known(), 'tinroof', amount, 'Here', AT.day);
      expect(review.level, `${amount} was allowed`).toBe('stop');
      expect(canSend(review)).toBe(false);
      expect(review.findings.map((f) => f.code)).toContain('bad-amount');
    }
  });

  it('says nothing about the amount when it is ordinary', () => {
    expect(codes(known(), 'tinroof', 1_000)).not.toContain('bad-amount');
  });
});

describe('sends that cannot go at all', () => {
  it('refuses a name that is not a username', () => {
    expect(codes(known(), 'no', 500)).toContain('bad-name');
  });

  it('refuses the player themselves, whatever the case', () => {
    expect(codes(known(), 'PEBBLE', 500)).toContain('self');
  });

  it('refuses a blocked player', () => {
    const review = reviewSend(known(), 'tinroof', 500, 'Hi', AT.day, ['TinRoof']);
    expect(review.findings.map((f) => f.code)).toContain('blocked');
    expect(canSend(review)).toBe(false);
  });

  it('refuses more coins than the wallet holds', () => {
    expect(codes(openWallet('pebble', 100, AT), 'tinroof', 5_000)).toContain('short');
  });

  it('refuses more than a day of sending may carry', () => {
    expect(codes(known(2_000_000), 'tinroof', SEND_GUARD.sendCapMinor + 1)).toContain('day-cap');
  });

  it('counts what has already gone today against the cap', () => {
    const first = transfer(
      openWallet('pebble', 2_000_000, AT),
      openWallet('tinroof'),
      SEND_GUARD.sendCapMinor - 100,
      'Earlier',
      AT,
    );
    if (!first.ok) throw new Error('should have sent');
    expect(codes(first.from, 'tinroof', 500)).toContain('day-cap');
  });
});

describe('sends that go, but ask twice', () => {
  it('warns about a stranger once the amount is worth warning about', () => {
    expect(codes(known(), 'hatch', SEND_GUARD.strangerCareMinor)).toContain('unknown');
  });

  it('stays quiet about a stranger over small change', () => {
    expect(codes(known(), 'hatch', 100)).not.toContain('unknown');
  });

  it('stays quiet about someone the player has dealt with', () => {
    expect(codes(known(), 'tinroof', 50_000)).not.toContain('unknown');
  });

  it('warns when it is most of what the player has', () => {
    expect(codes(openWallet('pebble', 10_000, AT), 'tinroof', 9_000)).toContain('most-of-it');
  });

  it('asks for a note on a large unexplained send', () => {
    expect(codes(known(), 'tinroof', SEND_GUARD.noteWantedMinor, '')).toContain('no-note');
  });

  it('does not nag for a note on small change', () => {
    expect(codes(known(), 'tinroof', 200, '')).not.toContain('no-note');
  });

  it('lets a careful send through', () => {
    const review = reviewSend(known(), 'tinroof', 1_000, 'The pizza', AT.day);
    expect(review.level).toBe('ok');
    expect(review.findings).toEqual([]);
    expect(canSend(review)).toBe(true);
  });
});

describe('the level the screen reacts to', () => {
  it('reports the worst thing found, not the first', () => {
    // A send that is both to a stranger and more than the wallet holds must
    // stop, not merely ask twice.
    const review = reviewSend(openWallet('pebble', 100, AT), 'hatch', 90_000, '', AT.day);
    expect(review.level).toBe('stop');
  });

  it('reports care when nothing is fatal', () => {
    expect(reviewSend(known(), 'hatch', 9_000, 'Hello', AT.day).level).toBe('care');
  });
});

describe('coins go only to a roommate in the flat', () => {
  const wallet = openWallet('scrapper', 50_000, AT);

  it('stops a handle that is not one of the flat', () => {
    const review = reviewSend(wallet, 'stranger', 1_000, 'Pizza', AT.day, [], ['gymbro']);
    expect(canSend(review)).toBe(false);
    expect(review.findings.map((f) => f.code)).toContain('not-housemate');
  });

  it('lets a roommate through', () => {
    const review = reviewSend(wallet, 'GymBro', 1_000, 'Pizza', AT.day, [], ['gymbro']);
    expect(canSend(review)).toBe(true);
  });
});
