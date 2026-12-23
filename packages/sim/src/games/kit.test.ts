import { describe, expect, it } from 'vitest';
import {
  advanceRun,
  newHand,
  replayGame,
  startRun,
  tickRun,
  type GameInput,
  type GameRules,
} from './kit.js';

interface Diary {
  readonly tick: number;
  readonly seen: readonly GameInput[];
}

/** A game that only writes down what it was given, for ten ticks. */
const DIARY: GameRules<Diary, 'ten'> = {
  create: () => ({ tick: 0, seen: [] }),
  step: (state, input) => ({ tick: state.tick + 1, seen: [...state.seen, input] }),
  events: (state) => (state.tick === 10 ? ['ten'] : []),
  done: (state) => state.tick >= 10,
  mostTicks: 10,
};

describe('the kit every game runs on', () => {
  it('plays back both kinds of hand on the very ticks they happened', () => {
    const run = startRun(DIARY, 1);
    const hand = newHand();
    for (let tick = 0; tick < 10; tick += 1) {
      hand.x = tick / 10;
      hand.y = -tick / 20;
      if (tick === 1 || tick === 2 || tick === 7) hand.taps += 1;
      if (tick === 4) hand.acts += 1;
      tickRun(run, hand);
    }
    expect(run.state.seen.map((one) => one.tap).indexOf(true)).toBe(1);
    expect(run.state.seen.filter((one) => one.tap)).toHaveLength(3);
    expect(run.state.seen.findIndex((one) => one.act)).toBe(4);
    /* The place is read once in three ticks and stands between. */
    expect(run.state.seen.map((one) => one.x)).toEqual([0, 0, 0, 30, 30, 30, 60, 60, 60, 90]);
    expect(run.readings).toHaveLength(4);
    expect(replayGame(DIARY, 1, run.readings)).toEqual(run.state);
  });

  it('gives two taps between ticks a tick each, and loses neither', () => {
    const run = startRun(DIARY, 1);
    const hand = newHand();
    hand.taps = 2;
    tickRun(run, hand);
    tickRun(run, hand);
    tickRun(run, hand);
    expect(run.state.seen.map((one) => one.tap)).toEqual([true, true, false]);
  });

  it('keeps to the clock in whole ticks and stops at the end', () => {
    const run = startRun(DIARY, 1);
    const heard: string[] = [];
    const listen = { after: (event: string) => heard.push(event) };
    advanceRun(run, newHand(), 0.05, listen);
    expect(run.tick).toBe(3);
    advanceRun(run, newHand(), 5, listen);
    expect(run.tick).toBe(10);
    expect(heard).toEqual(['ten']);
  });

  it('refuses a list no run could have made', () => {
    const run = startRun(DIARY, 1);
    const hand = newHand();
    while (!DIARY.done(run.state)) tickRun(run, hand);
    const { readings } = run;
    expect(replayGame(DIARY, 1, readings.slice(0, 2))).toBeNull();
    expect(replayGame(DIARY, 1, [...readings, 0])).toBeNull();
    expect(replayGame(DIARY, 1, [...readings.slice(0, 3), -1])).toBeNull();
    expect(replayGame(DIARY, 1, [...readings.slice(0, 3), 0.5])).toBeNull();
    expect(replayGame(DIARY, 1, [...readings.slice(0, 3), 1e9])).toBeNull();
  });
});
