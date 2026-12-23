import { describe, expect, it } from 'vitest';
import { PORTER } from '@roomate/content';
import {
  PORTER_RULES,
  createPorter,
  porterFlight,
  porterPlace,
  porterTop,
  stepPorter,
  type PorterState,
} from './porter.js';
import { THUMBS, averagePorter } from './thumbs.testkit.js';
import { handStep, newHand, replayGame, startRun, tickRun } from './kit.js';

type Thumb = (state: PorterState) => number;

const still: Thumb = () => 0;

/** Goes where the next one lands, allowing for the lean. `late` is ticks after the throw before he looks. */
function chaser(late: number, aimError: number): Thumb {
  return (state) => {
    const one = state.throws[state.next];
    if (one === undefined || state.phaseTick < one.tick + late)
      return handStep(state.x / PORTER.reach);
    const last = state.held.length - 1;
    const lean = last < 0 ? 0 : porterPlace(state, last).x - state.x;
    const wobble = (state.next % 2 === 0 ? 1 : -1) * aimError;
    return handStep((one.landsAt - lean + wobble) / PORTER.reach);
  };
}

function play(
  seed: number,
  thumb: Thumb,
): { end: PorterState; readings: number[]; topples: number } {
  const run = startRun(PORTER_RULES, seed);
  const hand = newHand();
  let topples = 0;
  while (run.state.phase !== 'done') {
    hand.x = thumb(run.state) / 100;
    tickRun(run, hand);
    topples += run.state.events.filter((e) => e.kind === 'topple').length;
    if (run.tick > 20_000) throw new Error('A run never ended.');
  }
  return { end: run.state, readings: run.readings, topples };
}

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 1);
const share = (end: PorterState): number =>
  end.results.reduce((sum, r) => sum + r.carried, 0) /
  end.results.reduce((sum, r) => sum + r.thrown, 0);
const average = (thumb: Thumb): number =>
  SEEDS.reduce((sum, seed) => sum + share(play(seed, thumb).end), 0) / SEEDS.length;

describe('the porter', () => {
  it('plays the same run from the same seed and thumb', () => {
    const run = play(42, chaser(10, 0.05));
    expect(replayGame(PORTER_RULES, 42, run.readings)).toEqual({ ...run.end });
  });

  it('drops the first crate where he stands, so a new player catches one', () => {
    for (const seed of SEEDS) {
      let state = createPorter(seed);
      while (state.next === 0) state = stepPorter(state, 0);
      expect(state.held).toHaveLength(1);
    }
  });

  it('can be done in full, and rewards the better thumb', () => {
    const sharp = average(chaser(8, 0));
    const loose = average(chaser(35, 0.17));
    const idle = average(still);
    expect(sharp).toBeGreaterThan(0.95);
    expect(loose).toBeLessThan(sharp - 0.05);
    expect(loose).toBeGreaterThan(0.4);
    expect(idle).toBeLessThan(0.45);
  });

  it('topples for a careless thumb, keeps what was at the bottom, and takes the points back', () => {
    let seen = 0;
    for (const seed of SEEDS) {
      let state = createPorter(seed);
      const thumb: Thumb = chaser(20, 0.17);
      let input = 0;
      while (state.phase !== 'done') {
        if (state.tick % 3 === 0) input = thumb(state);
        const after = stepPorter(state, input);
        const fell = after.events.find((e) => e.kind === 'topple');
        if (fell !== undefined) {
          seen += 1;
          expect(after.held.length).toBe(PORTER.sway.keeps);
          expect(after.score).toBeLessThan(state.score + PORTER.points.crate);
        }
        state = after;
      }
      expect(state.score).toBeGreaterThanOrEqual(0);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('gives a careless thumb a spill to laugh at, and never an empty board', () => {
    const [first] = averagePorter(THUMBS.careless, 150);
    expect(first?.spilt).toBeGreaterThan(0.5);
    expect(first?.empty).toBe(0);
    expect(first?.carried).toBeGreaterThan(3);
  });

  it('does not let a careful thumb win the third van every time', () => {
    const vans = averagePorter(THUMBS.careful, 150);
    expect(vans[0]?.good).toBeCloseTo(1);
    expect(vans[2]?.good).toBeLessThan(0.92);
    expect(vans[2]?.good).toBeGreaterThan(0.7);
    /* The tower is a danger to an ordinary thumb, not only to a jerk of one. */
    expect(averagePorter(THUMBS.average, 150)[2]?.topples).toBeGreaterThan(0.4);
  });

  it('puts every throw where he can reach it', () => {
    for (const seed of SEEDS) {
      let state = createPorter(seed);
      while (state.phase !== 'done') {
        if (state.phaseTick === 0) {
          for (const one of state.throws) {
            expect(Math.abs(one.landsAt)).toBeLessThanOrEqual(PORTER.reach);
          }
        }
        state = stepPorter(state, 0);
      }
    }
  });

  it('throws higher than the tallest tower', () => {
    const tallest = porterTop(
      ['apples', 'apples', 'apples', 'apples', 'apples', 'apples', 'apples', 'duck'].map(
        (load) => ({ load: load as 'apples' | 'duck', off: 0, cracked: false }),
      ),
    );
    const one = { load: 'apples', landsAt: 0, tick: 0 } as const;
    const heights = Array.from({ length: PORTER.flightTicks }, (_, i) => porterFlight(one, i).y);
    expect(Math.max(...heights)).toBeGreaterThan(tallest);
  });

  it('refuses a list no run could have made', () => {
    const run = play(5, chaser(8, 0));
    expect(replayGame(PORTER_RULES, 5, run.readings.slice(0, 50))).toBeNull();
    expect(replayGame(PORTER_RULES, 5, [...run.readings.slice(0, -1), 1e9])).toBeNull();
    expect(replayGame(PORTER_RULES, 5, [...run.readings.slice(0, -1), 0.5])).toBeNull();
    expect(
      replayGame(
        PORTER_RULES,
        5,
        Array.from({ length: 5_000 }, () => 0),
      ),
    ).toBeNull();
    /* Another seed's list is a worse run, not a refusal: the crates land elsewhere. */
    const other = replayGame(PORTER_RULES, 6, run.readings);
    expect(other === null || share(other) < share(run.end)).toBe(true);
  });
});
