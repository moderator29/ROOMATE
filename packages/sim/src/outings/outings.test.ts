import { describe, expect, it } from 'vitest';
import {
  CLOTHING_STALL,
  CORNER_SHOP,
  DEALER,
  FLATMATES,
  GROCER,
  HARDWARE_STALL,
  MARKET_BUILDING,
  OUTINGS,
  SHOWROOM,
  SOCIAL_VENUE,
  SQUARE_BLOCK,
  type CharacterId,
} from '@roomate/content';
import {
  milkOwed,
  mateWhereabouts,
  outingsOn,
  stayIn,
  walkMinutes,
  type OutingWorld,
} from './outings.js';

/** Metres of pavement from Number 14, near enough: the client measures its own. */
const METRES: Readonly<Record<string, number>> = {
  [CORNER_SHOP]: 27,
  [CLOTHING_STALL]: 37,
  [GROCER]: 58,
  [HARDWARE_STALL]: 58,
  [MARKET_BUILDING]: 73,
  [SQUARE_BLOCK]: 87,
  [DEALER]: 120,
  [SHOWROOM]: 127,
  [SOCIAL_VENUE]: 164,
};
const HOURS: Readonly<Record<string, readonly [number, number]>> = {
  [CORNER_SHOP]: [7, 23],
  [CLOTHING_STALL]: [8, 13],
  [GROCER]: [8, 20],
  [HARDWARE_STALL]: [7, 18],
  [DEALER]: [9, 19],
  [SHOWROOM]: [10, 18],
};
const ALL = FLATMATES.map(({ id }) => id);
const without = (who: CharacterId): readonly CharacterId[] => ALL.filter((id) => id !== who);
const CASTS = ALL.map(without);
const TUESDAY = 5;
const SATURDAY = 2;
const SUNDAY = 3;

const worldOf = (cast: readonly CharacterId[], seed = 'flat'): OutingWorld => ({
  cast,
  seed,
  walk: (place) => {
    const metres = METRES[place];
    return metres === undefined ? null : walkMinutes(metres);
  },
  open: (place, minute) => {
    const [from, to] = HOURS[place] ?? [0, 24];
    return minute >= from * 60 && minute < to * 60;
  },
});
const clock = (minute: number): string => {
  const of = minute % 1440;
  return `${String(Math.floor(of / 60)).padStart(2, '0')}:${String(of % 60).padStart(2, '0')}`;
};
const said = (day: number, cast: readonly CharacterId[]): string[] =>
  outingsOn(day, worldOf(cast)).map(
    (o) =>
      `${clock(o.leaves)}-${clock(o.home)} ${o.id.split(':').slice(1).join(' ')} ${o.brings ?? '-'}`,
  );

describe('the flatmates’ week', () => {
  it('is Tuesday and Saturday as they were written', () => {
    expect(said(TUESDAY, ALL)).toEqual([
      '08:00-09:17 bosslady one-hook hooks',
      '09:30-11:50 boss in-talks brochure',
      '13:22-17:38 freeloader market-hall carrots',
      '17:50-19:06 billpayer the-right-milk milk',
      '21:30-22:21 freeloader just-looking crisps',
    ]);
    expect(said(SATURDAY, ALL)).toEqual([
      '08:44-11:16 billpayer venue-corner-shop receipts',
      '11:25-12:27 bosslady a-whistle whistle',
      '13:22-17:38 freeloader market-hall lamp',
      '17:45-19:33 boss the-bench -',
      '20:20-21:02 billpayer the-late-milk milk',
      '22:00-01:27 freeloader somebody-elses-hat hat',
    ]);
  });

  it('brings one lamp home every Saturday, whoever the player is, and the milk after it or owed', () => {
    for (const player of ALL) {
      const world = worldOf(without(player));
      const day = outingsOn(SATURDAY, world);
      const lamp = day.filter(({ brings }) => brings === 'lamp');
      const milk = day.filter(({ brings }) => brings === 'milk');
      expect(lamp, player).toHaveLength(1);
      const night = (SATURDAY - 1) * 1440 + 21.5 * 60;
      if (player === 'billpayer') {
        expect(milk).toHaveLength(0);
        expect(milkOwed(night, world)).toBe(true);
        expect(milkOwed((SATURDAY - 1) * 1440 + 13 * 60, world)).toBe(false);
      } else {
        expect(milk, player).toHaveLength(1);
        expect(milk[0]?.leaves ?? 0).toBeGreaterThan(lamp[0]?.home ?? Infinity);
        expect(milkOwed(night, world)).toBe(false);
      }
    }
  });

  it('keeps everybody else in while one is out, and all of them in for the evening hour', () => {
    for (const cast of CASTS)
      for (let seed = 0; seed < 40; seed += 1) {
        const world = worldOf(cast, `seed-${String(seed)}`);
        let last = 0;
        for (let day = 1; day <= 14; day += 1) {
          for (const outing of outingsOn(day, world)) {
            expect(cast).toContain(outing.who);
            expect(outing.leaves).toBeGreaterThanOrEqual(last + OUTINGS.between);
            expect(outing.leaves).toBeLessThan(outing.arrives);
            expect(outing.departs).toBeLessThan(outing.home);
            const supper = (day - 1) * 1440 + 19 * 60 + 40;
            expect(outing.home <= supper || outing.leaves >= supper + 40).toBe(true);
            last = outing.home;
          }
          for (const minute of [19 * 60 + 40, 20 * 60, 20 * 60 + 19])
            for (const who of cast)
              expect(mateWhereabouts(who, (day - 1) * 1440 + minute, world).at).toBe('home');
        }
      }
  });

  it('goes nowhere on moving day or a Sunday, and not the same way every week', () => {
    expect(said(1, ALL)).toEqual([]);
    expect(said(SUNDAY, ALL)).toEqual([]);
    const weeks = new Set([4, 11, 18, 25, 32].map((day) => said(day, ALL).join()));
    expect(weeks.size).toBeGreaterThan(3);
  });

  it('knows where he is: on the way, there, on the way back, and home past midnight', () => {
    const world = worldOf(ALL);
    const start = (SATURDAY - 1) * 1440;
    const at = (who: CharacterId, hour: number) => mateWhereabouts(who, start + hour * 60, world);
    expect(at('freeloader', 21.9)).toEqual({ at: 'home' });
    expect(at('freeloader', 22 + 1 / 60)).toMatchObject({ at: 'stairs', back: false });
    expect(at('freeloader', 22.5)).toMatchObject({ at: 'way', back: false });
    expect(at('freeloader', 23.6)).toMatchObject({ at: 'place' });
    expect(at('freeloader', 24.5)).toMatchObject({ at: 'way', back: true });
    expect(at('freeloader', 25 + 26 / 60)).toMatchObject({ at: 'stairs', back: true });
    expect(at('freeloader', 25.5)).toEqual({ at: 'home' });
  });

  it('stays in when he is needed as he was to leave, and forgets it two days later', () => {
    const world = worldOf(ALL);
    const start = (TUESDAY - 1) * 1440;
    const span = { after: start + 17 * 60, upTo: start + 18 * 60 };
    const kept = stayIn([], span, world, (who) => who === 'billpayer');
    expect(kept).toEqual([`${String(TUESDAY)}:billpayer:the-right-milk`]);
    expect(mateWhereabouts('billpayer', start + 18.5 * 60, world, kept).at).toBe('home');
    expect(stayIn([], span, world, () => false)).toEqual([]);
    const later = { after: start + 2 * 1440, upTo: start + 2 * 1440 + 1 };
    expect(stayIn(kept, later, world, () => false)).toEqual([]);
  });
});
