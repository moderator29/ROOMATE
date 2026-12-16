import { describe, expect, it } from 'vitest';
import { ECONOMY, EVICTION, EVICTION_NOTICE, PIZZA_CONFRONTATION, coins } from '@roomate/content';
import { createRng } from '../core/rng.js';
import {
  chargeArrears,
  createLandlord,
  evictionStage,
  grantGrace,
  movePatience,
  noticeDue,
  patienceFor,
  warningDue,
  rentArrears,
  serveNotice,
} from './eviction.js';
import { offersFor, resolveConfrontation, CONFRONT_REFUSAL } from './confront.js';

/** Rent falls on day 7, 14, 21, 28 with the lease in content. */
const RENT_DAY = ECONOMY.rentEveryDays;

describe('what the household owes', () => {
  it('owes nothing before the first rent day', () => {
    expect(rentArrears(0, RENT_DAY - 1)).toEqual({ missedDays: 0, feesMinor: 0, owedMinor: 0 });
  });

  it('owes one rent the day it is missed', () => {
    expect(rentArrears(0, RENT_DAY)).toEqual({
      missedDays: 1,
      feesMinor: 0,
      owedMinor: ECONOMY.rentAmount,
    });
  });

  it('puts a late fee already run up on the notice, on top of the rent', () => {
    const owed = rentArrears(0, RENT_DAY, ECONOMY.lateFee);
    expect(owed.feesMinor).toBe(ECONOMY.lateFee);
    expect(owed.owedMinor).toBe(ECONOMY.rentAmount + ECONOMY.lateFee);
  });

  it('owes two rents a fortnight in, and the figure is exact', () => {
    const owed = rentArrears(0, RENT_DAY * 2);
    expect(owed.missedDays).toBe(2);
    expect(owed.owedMinor).toBe(ECONOMY.rentAmount * 2);
  });

  it('owes nothing for a day already settled', () => {
    expect(rentArrears(RENT_DAY, RENT_DAY + 3).missedDays).toBe(0);
  });
});

describe('the ladder', () => {
  it('starts clear and falls a step per missed rent day', () => {
    expect(evictionStage(patienceFor(0))).toBe('clear');
    /* The first missed rent is a warning, never the notice straight away. */
    expect(evictionStage(patienceFor(1))).toBe('warned');
    expect(evictionStage(patienceFor(2))).toBe('notice');
    expect(evictionStage(patienceFor(3))).toBe('final');
  });

  it('never falls below nought or climbs above a hundred', () => {
    expect(patienceFor(99)).toBe(EVICTION.patienceMin);
    expect(movePatience(createLandlord(), 50).patience).toBe(EVICTION.patienceMax);
    expect(movePatience(createLandlord(), -500).patience).toBe(EVICTION.patienceMin);
  });

  it('charges the arrears once, however often it is asked', () => {
    const owed = rentArrears(0, RENT_DAY);
    const once = chargeArrears(createLandlord(), owed);
    const twice = chargeArrears(once, owed);
    expect(twice.patience).toBe(once.patience);
  });
});

/** The second rent day: two missed, the notice. */
const LATE_DAY = RENT_DAY * 2;

describe('the knock on the door', () => {
  it('never comes to a tenant who pays', () => {
    const landlord = createLandlord();
    expect(noticeDue(landlord, RENT_DAY, RENT_DAY + 1).due).toBe(false);
  });

  it('warns on the first rent day that goes unpaid, and does not knock yet', () => {
    const before = createLandlord();
    const landlord = chargeArrears(before, rentArrears(0, RENT_DAY));
    const check = noticeDue(landlord, 0, RENT_DAY);
    expect(check.due).toBe(false);
    expect(check.stage).toBe('warned');
    expect(warningDue(before, landlord)).toBe(true);
    expect(warningDue(landlord, landlord)).toBe(false);
  });

  it('comes on the second rent day that goes unpaid', () => {
    const landlord = chargeArrears(createLandlord(), rentArrears(0, LATE_DAY));
    const check = noticeDue(landlord, 0, LATE_DAY);
    expect(check.due).toBe(true);
    expect(check.stage).toBe('notice');
    expect(check.arrears.owedMinor).toBe(ECONOMY.rentAmount * 2);
  });

  it('does not come twice inside his cooldown', () => {
    let landlord = chargeArrears(createLandlord(), rentArrears(0, LATE_DAY));
    landlord = serveNotice(landlord, LATE_DAY);
    expect(noticeDue(landlord, 0, LATE_DAY).due).toBe(false);
    expect(noticeDue(landlord, 0, LATE_DAY + EVICTION.cooldownDays).due).toBe(true);
  });

  it('holds off for the days a negotiation bought', () => {
    let landlord = chargeArrears(createLandlord(), rentArrears(0, LATE_DAY));
    landlord = grantGrace(landlord, LATE_DAY, 3);
    expect(noticeDue(landlord, 0, LATE_DAY + 2).due).toBe(false);
    expect(noticeDue(landlord, 0, LATE_DAY + 3).due).toBe(true);
  });
});

describe('answering the landlord', () => {
  const arrears = rentArrears(0, RENT_DAY);
  const broke = {
    day: RENT_DAY,
    balanceMinor: coins(250),
    arrears,
    landlord: chargeArrears(createLandlord(), arrears),
  };
  const flush = { ...broke, balanceMinor: coins(5_000) };

  it('refuses to pay what the jar cannot cover, and says how short', () => {
    const offers = offersFor(EVICTION_NOTICE, broke);
    const settle = offers.find((offer) => offer.choice.id === 'settle');
    expect(settle?.enabled).toBe(false);
    expect(settle?.hint).toBe('950');
    const refused = resolveConfrontation(createRng(1), EVICTION_NOTICE, 'settle', broke);
    expect(refused).toEqual({ ok: false, reason: CONFRONT_REFUSAL.cannotAfford });
  });

  it('numbers the choices from one, as the board draws them', () => {
    expect(offersFor(EVICTION_NOTICE, broke).map((offer) => offer.index)).toEqual([1, 2, 3]);
  });

  it('pays the exact arrears and clears the notice', () => {
    const answer = resolveConfrontation(createRng(1), EVICTION_NOTICE, 'settle', flush);
    expect(answer.ok).toBe(true);
    if (!answer.ok) return;
    expect(answer.result.settledMinor).toBe(ECONOMY.rentAmount);
    expect(answer.result.moneyDelta).toBe(-ECONOMY.rentAmount);
    expect(answer.result.rentPaidThroughDay).toBe(RENT_DAY);
    expect(answer.result.landlord.patience).toBe(EVICTION.patienceMax);
    expect(evictionStage(answer.result.landlord.patience)).toBe('clear');
  });

  it('takes the same answer from the same seed, twice', () => {
    const a = resolveConfrontation(createRng(99), EVICTION_NOTICE, 'negotiate', broke);
    const b = resolveConfrontation(createRng(99), EVICTION_NOTICE, 'negotiate', broke);
    expect(a).toEqual(b);
  });

  it('buys days when a negotiation lands, and puts the fee on the notice when it does not', () => {
    const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
    const answers = seeds
      .map((seed) => resolveConfrontation(createRng(seed), EVICTION_NOTICE, 'negotiate', broke))
      .flatMap((answer) => (answer.ok ? [answer.result] : []));
    const won = answers.filter((answer) => answer.succeeded);
    const lost = answers.filter((answer) => !answer.succeeded);
    expect(won.length).toBeGreaterThan(0);
    expect(lost.length).toBeGreaterThan(0);
    for (const answer of won) {
      expect(answer.moneyDelta).toBe(0);
      expect(answer.landlord.graceUntilDay).toBe(RENT_DAY + 3);
    }
    /* The fee goes on the notice, which is what the line on screen says:
       the jar of a household that cannot pay its rent never goes negative. */
    for (const answer of lost) {
      expect(answer.moneyDelta).toBe(0);
      expect(answer.noticeFeeMinor).toBe(ECONOMY.lateFee);
    }
  });

  it('leaves the arrears standing when the player hides', () => {
    const answer = resolveConfrontation(createRng(2), EVICTION_NOTICE, 'hide', broke);
    expect(answer.ok).toBe(true);
    if (!answer.ok) return;
    expect(answer.result.settledMinor).toBe(0);
    expect(answer.result.rentPaidThroughDay).toBeUndefined();
    expect(answer.result.landlord.patience).toBeLessThan(broke.landlord.patience);
  });

  it('refuses an answer that is not on the stack', () => {
    expect(resolveConfrontation(createRng(1), EVICTION_NOTICE, 'run-away', broke)).toEqual({
      ok: false,
      reason: CONFRONT_REFUSAL.unknownChoice,
    });
  });
});

describe('answering a roommate', () => {
  const context = {
    day: 3,
    balanceMinor: coins(100),
    arrears: { missedDays: 0, feesMinor: 0, owedMinor: 0 },
    landlord: createLandlord(),
  };

  it('offers all three, every one of them takeable', () => {
    const offers = offersFor(PIZZA_CONFRONTATION, context);
    expect(offers).toHaveLength(3);
    expect(offers.every((offer) => offer.enabled)).toBe(true);
  });

  it('moves no money, because no money is involved', () => {
    for (const choice of PIZZA_CONFRONTATION.choices) {
      const answer = resolveConfrontation(createRng(7), PIZZA_CONFRONTATION, choice.id, context);
      expect(answer.ok).toBe(true);
      if (!answer.ok) return;
      expect(answer.result.moneyDelta).toBe(0);
      expect(answer.result.landlord).toEqual(context.landlord);
    }
  });

  it('trades a full belly against the flat liking you', () => {
    const keep = resolveConfrontation(createRng(7), PIZZA_CONFRONTATION, 'ignore-him', context);
    const share = resolveConfrontation(createRng(7), PIZZA_CONFRONTATION, 'share-it', context);
    expect(keep.ok && share.ok).toBe(true);
    if (!keep.ok || !share.ok) return;
    expect(keep.result.needDeltas.hunger ?? 0).toBeGreaterThan(share.result.needDeltas.hunger ?? 0);
    expect(keep.result.needDeltas.social ?? 0).toBeLessThan(share.result.needDeltas.social ?? 0);
  });
});
