import { describe, expect, it } from 'vitest';
import { GIFT_GUARD, giftById } from '@roomate/content';
import { openWallet } from '@roomate/sim';
import {
  DAY_MS,
  DEAL_REACH_M,
  affordableGifts,
  allowanceLeft,
  carryGift,
  freshSocial,
  noteGift,
  noteReport,
  noteSay,
  priceOf,
  reviewGift,
  reviewReport,
  reviewSay,
  setReach,
  unmute,
  type GiftRequest,
} from './social.js';

const NOW = 1_700_000_000_000;

const brew = giftById('brew');
const rentHand = giftById('rent-hand');
if (!brew || !rentHand) throw new Error('the gift table must hold a brew and a hand with rent');

function ask(overrides: Partial<GiftRequest> = {}): GiftRequest {
  return {
    giftId: 'brew',
    fromId: 'aaaaaaaaa',
    toId: 'bbbbbbbbb',
    from: freshSocial(NOW),
    to: freshSocial(NOW),
    wallet: openWallet('aaaaaaaaa', 100_000),
    apartMetres: 1,
    now: NOW,
    ...overrides,
  };
}

describe('a session id is random', () => {
  it('can be given to whatever it starts with: a dash, an underscore, a capital', () => {
    for (const toId of ['-Ab3dE_9x', '_zzZ-0aQ1', 'Q-_-_-_-q', 'bbbbbbbbb']) {
      expect(reviewGift(ask({ toId })), toId).toMatchObject({ ok: true });
    }
  });

  it('still keeps the day’s tally per player, and a mute, for such an id', () => {
    const toId = '_zzZ-0aQ1';
    const given = noteGift(freshSocial(NOW), toId, GIFT_GUARD.perPlayerDayCapMinor, NOW);
    const later = NOW + GIFT_GUARD.cooldownMs + 1;
    expect(reviewGift(ask({ toId, from: given, now: later }))).toEqual({
      ok: false,
      code: 'player-cap',
    });
    expect(reviewGift(ask({ toId: 'bbbbbbbbb', from: given, now: later })).ok).toBe(true);
  });
});

describe('the price of a gift comes from the server', () => {
  it('reads every amount out of its own table', () => {
    expect(priceOf('brew')?.amountMinor).toBe(brew.amountMinor);
    expect(priceOf('rent-hand')?.amountMinor).toBe(rentHand.amountMinor);
  });

  it('moves exactly the table amount, whatever the caller hoped for', () => {
    const giver = openWallet('aaaaaaaaa', 100_000);
    const taker = openWallet('bbbbbbbbb', 0);
    const done = carryGift(brew, giver, taker, NOW);
    if (!done.ok) throw new Error('a funded brew must go through');
    expect(done.amountMinor).toBe(brew.amountMinor);
    expect(done.from.balanceMinor).toBe(100_000 - brew.amountMinor);
    expect(done.to.balanceMinor).toBe(brew.amountMinor);
  });

  it('conserves coins: what leaves one wallet lands in the other', () => {
    const giver = openWallet('aaaaaaaaa', 100_000);
    const taker = openWallet('bbbbbbbbb', 7_000);
    const done = carryGift(rentHand, giver, taker, NOW);
    if (!done.ok) throw new Error('a funded hand with rent must go through');
    expect(done.from.balanceMinor + done.to.balanceMinor).toBe(107_000);
  });
});

describe('a gift is refused', () => {
  it('to yourself', () => {
    expect(reviewGift(ask({ toId: 'aaaaaaaaa' }))).toEqual({ ok: false, code: 'self' });
  });

  it('when they have left the flat', () => {
    expect(reviewGift(ask({ to: undefined }))).toEqual({ ok: false, code: 'gone' });
  });

  it('when either of them has muted the other', () => {
    const muted = { ...freshSocial(NOW), muted: ['bbbbbbbbb'] };
    expect(reviewGift(ask({ from: muted })).ok).toBe(false);
    const theyMuted = { ...freshSocial(NOW), muted: ['aaaaaaaaa'] };
    expect(reviewGift(ask({ to: theyMuted }))).toEqual({ ok: false, code: 'blocked' });
  });

  it('from across the room', () => {
    expect(reviewGift(ask({ apartMetres: DEAL_REACH_M + 0.1 }))).toEqual({
      ok: false,
      code: 'not-near',
    });
  });

  it('before the cooldown has passed', () => {
    const from = noteGift(freshSocial(NOW), 'bbbbbbbbb', brew.amountMinor, NOW);
    expect(reviewGift(ask({ from, now: NOW + GIFT_GUARD.cooldownMs - 1 }))).toEqual({
      ok: false,
      code: 'too-soon',
    });
  });

  it('when they are not taking coins from strangers', () => {
    expect(reviewGift(ask({ to: setReach(freshSocial(NOW), 'nobody') }))).toEqual({
      ok: false,
      code: 'closed',
    });
    expect(reviewGift(ask({ to: setReach(freshSocial(NOW), 'friends') }))).toEqual({
      ok: false,
      code: 'closed',
    });
  });

  it('when the giver cannot afford it', () => {
    expect(reviewGift(ask({ wallet: openWallet('aaaaaaaaa', 10) }))).toEqual({
      ok: false,
      code: 'short',
    });
  });

  it('once the day is given away', () => {
    let from = freshSocial(NOW);
    from = noteGift(from, 'ccccccccc', GIFT_GUARD.dayCapMinor, NOW);
    expect(reviewGift(ask({ from, now: NOW + GIFT_GUARD.cooldownMs }))).toEqual({
      ok: false,
      code: 'day-cap',
    });
  });

  it('once one player has had their share of the day', () => {
    let from = freshSocial(NOW);
    from = noteGift(from, 'bbbbbbbbb', GIFT_GUARD.perPlayerDayCapMinor, NOW);
    expect(reviewGift(ask({ from, now: NOW + GIFT_GUARD.cooldownMs }))).toEqual({
      ok: false,
      code: 'player-cap',
    });
  });

  it('for a gift this build does not know', () => {
    // Narrowed through unknown: the wire schema refuses this already, and the
    // point of the test is that the rules refuse it too if it ever got past.
    const made = ask({ giftId: 'golden-ticket' as unknown as GiftRequest['giftId'] });
    expect(reviewGift(made)).toEqual({ ok: false, code: 'no-gift' });
  });
});

describe('a gift goes through', () => {
  it('when both of them are willing and it is affordable', () => {
    expect(reviewGift(ask())).toEqual({ ok: true, gift: brew });
  });

  it('again, once the cooldown has passed', () => {
    const from = noteGift(freshSocial(NOW), 'bbbbbbbbb', brew.amountMinor, NOW);
    expect(reviewGift(ask({ from, now: NOW + GIFT_GUARD.cooldownMs })).ok).toBe(true);
  });

  it('and the day cap starts again tomorrow', () => {
    const from = noteGift(freshSocial(NOW), 'ccccccccc', GIFT_GUARD.dayCapMinor, NOW);
    expect(allowanceLeft(from, NOW)).toBe(0);
    expect(allowanceLeft(from, NOW + DAY_MS)).toBe(GIFT_GUARD.dayCapMinor);
    expect(reviewGift(ask({ from, now: NOW + DAY_MS })).ok).toBe(true);
  });
});

describe('what the giver is offered', () => {
  it('leaves out anything they cannot pay for', () => {
    const offered = affordableGifts(brew.amountMinor, GIFT_GUARD.dayCapMinor);
    expect(offered.every((gift) => gift.amountMinor <= brew.amountMinor)).toBe(true);
    expect(offered.map((gift) => gift.id)).toContain('brew');
    expect(offered.map((gift) => gift.id)).not.toContain('rent-hand');
  });

  it('leaves out anything over what is left of the day', () => {
    expect(affordableGifts(1_000_000, 0)).toEqual([]);
  });

  it('offers the cheapest first', () => {
    const offered = affordableGifts(1_000_000, GIFT_GUARD.dayCapMinor);
    const amounts = offered.map((gift) => gift.amountMinor);
    expect([...amounts].sort((a, b) => a - b)).toEqual(amounts);
  });
});

describe('saying things', () => {
  it('is allowed the first time', () => {
    expect(reviewSay(freshSocial(NOW), NOW)).toEqual({ ok: true });
  });

  it('is refused while the last line is still fresh', () => {
    const said = noteSay(freshSocial(NOW), NOW);
    expect(reviewSay(said, NOW + GIFT_GUARD.sayCooldownMs - 1)).toEqual({
      ok: false,
      code: 'too-soon',
    });
    expect(reviewSay(said, NOW + GIFT_GUARD.sayCooldownMs)).toEqual({ ok: true });
  });
});

describe('muting and reporting', () => {
  it('mutes at once and stops coins in both directions', () => {
    const muted = noteReport(freshSocial(NOW), 'bbbbbbbbb', NOW);
    expect(muted.muted).toContain('bbbbbbbbb');
    expect(reviewGift(ask({ from: muted, now: NOW + DAY_MS }))).toEqual({
      ok: false,
      code: 'blocked',
    });
  });

  it('cannot be aimed at yourself', () => {
    expect(reviewReport(freshSocial(NOW), 'aaaaaaaaa', 'aaaaaaaaa', NOW)).toEqual({
      ok: false,
      code: 'self',
    });
  });

  it('is rate limited, so the queue cannot be flooded', () => {
    const filed = noteReport(freshSocial(NOW), 'ccccccccc', NOW);
    expect(reviewReport(filed, 'aaaaaaaaa', 'ddddddddd', NOW + 1)).toEqual({
      ok: false,
      code: 'too-soon',
    });
    expect(
      reviewReport(filed, 'aaaaaaaaa', 'ddddddddd', NOW + GIFT_GUARD.reportCooldownMs),
    ).toEqual({ ok: true });
  });

  it('stops counting after a whole session of them', () => {
    const many = { ...freshSocial(NOW), reportsFiled: GIFT_GUARD.reportsPerSession };
    expect(reviewReport(many, 'aaaaaaaaa', 'ddddddddd', NOW + DAY_MS)).toEqual({
      ok: false,
      code: 'day-cap',
    });
  });

  it('lets the muter change their mind, and nobody else', () => {
    const muted = noteReport(freshSocial(NOW), 'bbbbbbbbb', NOW);
    expect(unmute(muted, 'bbbbbbbbb').muted).toEqual([]);
  });
});
