/** The Bill-Payer goes for milk on a Tuesday: through the flat's own door, and back through it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOCK, FLAT_3B, type CharacterId } from '@roomate/content';
import {
  buildObstacles,
  createAgents,
  createClock,
  createHousehold,
  createRng,
  mateWhereabouts,
  outingsOn,
  rotaMinute,
  stepAgents,
  tickClock,
  type SimClock,
} from '@roomate/sim';

const store = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  },
});
const { createMatesOut } = await import('./matesOut.ts');
const { houseCast } = await import('./household.ts');
const { outingWorld, passOutings, useOutings, whereIsMate } = await import('../state/outings.ts');
const { parseFlatSave } = await import('../state/flatSave.ts');
const { useProfile } = await import('../state/profile.ts');
const { useGameStore } = await import('./store.ts');

const TUESDAY = 5;
const OBSTACLES = buildObstacles(FLAT_3B);
const STEP = 0.2;

/** Lives the flat from one clock for some minutes, and says who came, went and spoke. */
function live(player: CharacterId, from: SimClock, minutes: number) {
  const cast = houseCast(player);
  const mates = createMatesOut(
    FLAT_3B,
    cast.map(({ id }) => id),
  );
  let agents = createAgents(FLAT_3B, createRng(5), player, cast);
  let clock = from;
  let household = createHousehold();
  const seen: { minute: number; who: string; is: string }[] = [];
  const held = new Map<string, string>();
  let inside = new Set(cast.map(({ id }) => id));
  for (let k = 0; k < minutes / STEP; k += 1) {
    const previousClock = clock;
    clock = tickClock(clock, (STEP * CLOCK.secondsPerSimHour) / 60);
    const out = stepAgents(agents, {
      clock,
      previousClock,
      household,
      obstacles: OBSTACLES,
      apartment: FLAT_3B,
      player: null,
      dtSeconds: (STEP * CLOCK.secondsPerSimHour) / 60,
      dtMinutes: STEP,
    });
    household = out.household;
    passOutings(previousClock, clock);
    const step = mates.step(out.state, clock);
    agents = step.agents;
    const now = new Set(agents.agents.map(({ id }) => id));
    const minute = Math.round(clock.minuteOfDay);
    for (const { who, text } of step.said) seen.push({ minute, who, is: text });
    for (const id of inside) if (!now.has(id)) seen.push({ minute, who: id, is: 'gone' });
    for (const id of now) if (!inside.has(id)) seen.push({ minute, who: id, is: 'back' });
    for (const id of now) {
      const item = mates.carrying(id, clock);
      if (item !== null) held.set(id, item);
    }
    inside = now;
    expect(now.size + mates.count()).toBe(cast.length);
  }
  return { seen, held, clock, mates };
}

beforeEach(() => {
  useProfile.setState({ characterId: 'boss' });
  useOutings.getState().keep([]);
  useGameStore.getState().patch({ pendingEvent: null });
});
afterEach(() => store.clear());

describe('a flatmate goes out and comes home', () => {
  it('measures the week on the real street and has every written errand in it', () => {
    const keys = (day: number) => outingsOn(day, outingWorld()).map(({ id }) => id.split(':')[2]);
    expect(keys(TUESDAY)).toEqual(['one-hook', 'market-hall', 'the-right-milk', 'just-looking']);
    expect(keys(2)).toEqual([
      'venue-corner-shop',
      'a-whistle',
      'market-hall',
      'the-late-milk',
      'somebody-elses-hat',
    ]);
  });

  it('says he is off, goes by the door, and is back with the milk when the timetable says', () => {
    const [milk] = outingsOn(TUESDAY, outingWorld()).filter(({ brings }) => brings === 'milk');
    if (milk === undefined) throw new Error('no milk');
    const start = createClock(TUESDAY, 17.3);
    const { seen, held } = live('boss', { ...start, minuteOfDay: 17 * 60 + 20 }, 140);
    const his = seen.filter(({ who }) => who === 'billpayer');
    expect(his.map(({ is }) => is)).toEqual([milk.lines.out, 'gone', milk.lines.back, 'back']);
    const at = (is: string) => his.find((one) => one.is === is)?.minute ?? 0;
    expect(Math.abs(at('gone') - (milk.leaves % 1440))).toBeLessThan(15);
    expect(at('back')).toBe(Math.round(milk.home % 1440));
    expect(held.get('billpayer')).toBe('fresh-milk');
  });

  it('is simply not there when the flat is opened while he is out', () => {
    const { seen } = live('boss', { day: TUESDAY, minuteOfDay: 18 * 60 + 20 }, 5);
    expect(seen).toEqual([{ minute: 18 * 60 + 20, who: 'billpayer', is: 'gone' }]);
  });

  it('stays in for the day when something at home wants him as he gets up to go', () => {
    const event = { id: 'x' } as unknown as ReturnType<
      typeof useGameStore.getState
    >['pendingEvent'];
    useGameStore.getState().patch({ pendingEvent: event });
    passOutings({ day: TUESDAY, minuteOfDay: 17 * 60 }, { day: TUESDAY, minuteOfDay: 18 * 60 });
    useGameStore.getState().patch({ pendingEvent: null });
    expect(useOutings.getState().stayedIn).toEqual([`${String(TUESDAY)}:billpayer:the-right-milk`]);
    const half = rotaMinute({ day: TUESDAY, minuteOfDay: 18 * 60 + 25 });
    expect(whereIsMate('billpayer', half).at).toBe('home');
    expect(mateWhereabouts('billpayer', half, outingWorld()).at).not.toBe('home');
  });

  it('loads a save from before anybody went out, and one with a list that is not a list', () => {
    const old = {
      clock: { day: 3, minuteOfDay: 700 },
      household: {
        balance: 100,
        cleanliness: 60,
        rentPaidThroughDay: 7,
        choresDone: 1,
        lateFeesMinor: 0,
      },
      needs: { hunger: 50, energy: 50, hygiene: 50, social: 50, sanity: 50 },
    };
    expect(parseFlatSave(old)?.clock).toEqual(old.clock);
    expect(parseFlatSave({ ...old, stayedIn: 'no' })?.clock).toEqual(old.clock);
    expect(parseFlatSave({ ...old, stayedIn: ['3:boss:x'] })?.stayedIn).toEqual(['3:boss:x']);
  });
});
