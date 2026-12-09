import { describe, expect, it } from 'vitest';
import { PAIR, PAIR_CHIPS, PAIR_REFUSAL } from '@roomate/content';
import { onCooldown, pairOffers, takePair, tooTiredToAnswer } from './pair.js';
import type { Needs } from '../needs/needs.js';

const WELL: Needs = { hunger: 70, energy: 70, hygiene: 70, social: 70, sanity: 70 };

const offers = (over: Partial<Parameters<typeof pairOffers>[0]> = {}) =>
  pairOffers({
    needs: WELL,
    minute: 1_000,
    history: {},
    theirMessObjectId: null,
    holdingFood: false,
    ...over,
  });

describe('pairOffers', () => {
  it('draws every chip, in the sheet order, whatever the state', () => {
    expect(offers().map((offer) => offer.chip.id)).toEqual(
      PAIR_CHIPS.slice(0, PAIR.maxChips).map((chip) => chip.id),
    );
  });

  it('opens a hello and a wind-up to anybody awake', () => {
    const open = offers().filter((offer) => offer.ok);
    expect(open.map((offer) => offer.chip.id)).toEqual(['greet', 'prank']);
  });

  it('opens the favour only when they left something behind', () => {
    const with_ = offers({ theirMessObjectId: 'sink' }).find((o) => o.chip.id === 'favour');
    expect(with_?.ok).toBe(true);
    expect(with_?.objectId).toBe('sink');
    const without = offers().find((o) => o.chip.id === 'favour');
    expect(without?.refusal).toBe(PAIR_REFUSAL.nothingOfTheirs);
  });

  it('opens the gift only with something in the paws', () => {
    expect(offers({ holdingFood: true }).find((o) => o.chip.id === 'gift')?.ok).toBe(true);
    expect(offers().find((o) => o.chip.id === 'gift')?.refusal).toBe(PAIR_REFUSAL.emptyPaws);
  });

  it('shuts everything while they are out cold, with one reason', () => {
    const asleep = offers({ needs: { ...WELL, energy: 2 }, holdingFood: true });
    expect(asleep.every((offer) => !offer.ok)).toBe(true);
    expect(new Set(asleep.map((offer) => offer.refusal))).toEqual(new Set([PAIR_REFUSAL.asleep]));
  });

  it('holds an approach down for its cooldown and lets it back after', () => {
    const history = { greet: 1_000 } as const;
    expect(onCooldown('greet', history, 1_000 + PAIR.cooldownMinutes - 1)).toBe(true);
    expect(onCooldown('greet', history, 1_000 + PAIR.cooldownMinutes)).toBe(false);
    const soon = offers({ history, minute: 1_010 }).find((o) => o.chip.id === 'greet');
    expect(soon?.refusal).toBe(PAIR_REFUSAL.justDid);
  });

  it('knows when a raccoon is past answering', () => {
    expect(tooTiredToAnswer({ ...WELL, energy: PAIR.asleepEnergyUnder - 1 })).toBe(true);
    expect(tooTiredToAnswer(WELL)).toBe(false);
  });
});

const take = (over: Partial<Parameters<typeof takePair>[0]> = {}) =>
  takePair({
    seed: 7,
    responderId: 'boss',
    personality: 'hustler',
    approacherId: 'local',
    approach: 'greet',
    needs: WELL,
    relationship: { withId: 'local', warmth: 0, trust: 0 },
    grievances: [],
    fondness: [],
    day: 3,
    minute: 1_000,
    aboutObjectId: 'hello',
    ...over,
  });

describe('takePair', () => {
  it('answers with a line, a mark and a body', () => {
    const result = take();
    expect(result.response.line.length).toBeGreaterThan(0);
    expect(result.gesture.kind).toBe(result.response.gesture);
    expect(result.gesture.startedMinute).toBe(1_000);
    expect(result.gesture.seconds).toBeGreaterThan(0);
  });

  it('gives the same pair the same answer twice', () => {
    expect(take()).toEqual(take());
  });

  it('gives two personalities two different answers to the same hello', () => {
    const one = take({ personality: 'chill' }).response.line;
    const other = take({ personality: 'messy' }).response.line;
    expect(one).not.toBe(other);
  });

  it('costs warmth to wind somebody up and earns it to help them', () => {
    expect(take({ approach: 'prank' }).response.warmth).toBeLessThan(0);
    expect(take({ approach: 'favour' }).response.warmth).toBeGreaterThan(0);
  });

  it('files a favour as a memory and a hello as nothing', () => {
    expect(take({ approach: 'favour', aboutObjectId: 'sink' }).fondness?.aboutId).toBe('local');
    expect(take().fondness).toBeNull();
  });

  it('answers a greeting colder from somebody holding a grudge', () => {
    const warm = take().response;
    const sour = take({
      grievances: [{ aboutId: 'local', kind: 'left-dishes', objectId: 'sink', day: 3 }],
    }).response;
    expect(sour.warmth).toBeLessThanOrEqual(warm.warmth);
  });
});
