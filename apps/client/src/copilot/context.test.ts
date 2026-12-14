import { describe, expect, it } from 'vitest';
import { buildContext, type NosyFacts } from './context.ts';
import { NOSY_DEFAULTS, parseNosySettings } from './settings.ts';

const FACTS: NosyFacts = {
  clock: { day: 4, minuteOfDay: 600 },
  placeId: 'mainland/riverside/market-row/block-d/green-crate',
  household: { balance: 123_400, rentPaidThroughDay: 0 },
  work: {
    clock: { day: 4, minuteOfDay: 600 },
    place: 'mainland/riverside/market-row/block-d/green-crate',
    papers: [{ id: 'resident-card', issuedDay: 1 }],
    level: 2,
    doneToday: ['crate-sort'],
    shiftsToday: 1,
    oddToday: 0,
  },
};

describe('Nosy shares only what the switches allow', () => {
  it('shares everything with every switch on', () => {
    const context = buildContext(FACTS, { where: true, money: true, work: true });
    expect(context.placeId).toBe(FACTS.placeId);
    expect(context.money).toEqual({ balanceMinor: 123_400, rentPaidThroughDay: 0 });
    expect(context.work?.doneToday).toEqual(['crate-sort']);
  });

  it('shares nothing but the clock with every switch off', () => {
    const context = buildContext(FACTS, { where: false, money: false, work: false });
    expect(context).toEqual({ clock: { day: 4, minuteOfDay: 600 } });
  });

  it('honours each switch on its own', () => {
    expect(buildContext(FACTS, { where: false, money: true, work: true }).placeId).toBeUndefined();
    expect(buildContext(FACTS, { where: true, money: false, work: true }).money).toBeUndefined();
    expect(buildContext(FACTS, { where: true, money: true, work: false }).work).toBeUndefined();
  });

  it('falls back to the defaults on a stored value it cannot read', () => {
    expect(parseNosySettings('nonsense')).toEqual(NOSY_DEFAULTS);
    expect(parseNosySettings({ hints: false })).toEqual({ ...NOSY_DEFAULTS, hints: false });
  });
});
