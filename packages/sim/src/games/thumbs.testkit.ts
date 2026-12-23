/**
 * Three scripted thumbs for the porter, to see what the numbers do to a
 * player before a person tries them. They stand in for nobody: a real thumb
 * learns, panics and gets bored. Same seeds, same thumbs, same table.
 */

import { PORTER } from '@roomate/content';
import { createRng, nextRandom } from '../core/rng.js';
import { newHand, startRun, tickRun } from './kit.js';
import { PORTER_RULES, porterPlace, type PorterState } from './porter.js';

export interface Thumb {
  /** Seconds after a throw leaves the van before it starts for the landing. */
  readonly reacts: number;
  /** Metres either side of the right spot it settles, evenly spread. */
  readonly misses: number;
  /** How much of the tower's lean it allows for: 1 aims with the top crate, 0 with his feet. */
  readonly allows: number;
  /** Widths of the bay a second it can drag. */
  readonly drags: number;
}

export const THUMBS = {
  careful: { reacts: 0.25, misses: 0.05, allows: 1, drags: 2.5 },
  average: { reacts: 0.4, misses: 0.13, allows: 0.6, drags: 2 },
  careless: { reacts: 0.65, misses: 0.24, allows: 0, drags: 1.5 },
} as const satisfies Readonly<Record<string, Thumb>>;

export interface VanTally {
  carried: number;
  thrown: number;
  topples: number;
  ducks: number;
  score: number;
  /** Vans that ended with nothing on the board at all. */
  empty: number;
  /** Vans with something on the floor: the laugh. */
  spilt: number;
  /** Vans graded good. */
  good: number;
}

/** One run by one thumb: what each van came to. */
export function playPorter(seed: number, thumb: Thumb): VanTally[] {
  const run = startRun(PORTER_RULES, seed);
  const hand = newHand();
  let rng = createRng(seed ^ 0x5bd1e995);
  let off = 0;
  let aimedAt = '';
  const vans: VanTally[] = [];
  let before = 0;
  let topples = 0;
  while (!PORTER_RULES.done(run.state)) {
    const { state } = run;
    const next = state.throws[state.next];
    if (state.phase === 'van' && next !== undefined) {
      const name = `${String(state.van)}:${String(state.next)}`;
      if (name !== aimedAt) {
        aimedAt = name;
        const roll = nextRandom(rng);
        rng = roll.state;
        off = (roll.value * 2 - 1) * thumb.misses;
      }
      if (state.phaseTick >= next.tick + thumb.reacts * 60) {
        const want = (next.landsAt - leanOf(state) * thumb.allows + off) / PORTER.reach;
        const far = Math.max(-1, Math.min(1, want)) - hand.x;
        const most = (thumb.drags * 2) / 60;
        hand.x += Math.max(-most, Math.min(most, far));
      }
    }
    tickRun(run, hand);
    for (const event of run.state.events) {
      if (event.kind === 'topple') topples += 1;
      if (event.kind !== 'van') continue;
      const result = run.state.results[event.van];
      if (result === undefined) continue;
      vans.push({
        carried: result.carried,
        thrown: result.thrown,
        topples,
        ducks: result.duck ? 1 : 0,
        score: run.state.score - before,
        empty: result.carried === 0 ? 1 : 0,
        spilt: result.carried < result.thrown || !result.duck ? 1 : 0,
        good: result.grade === 'good' ? 1 : 0,
      });
      before = run.state.score;
      topples = 0;
    }
  }
  return vans;
}

/** Metres the top of the tower is to one side of him. */
function leanOf(state: PorterState): number {
  const last = state.held.length - 1;
  return last < 0 ? 0 : porterPlace(state, last).x - state.x;
}

/** The average of many runs, van by van. */
export function averagePorter(thumb: Thumb, runs: number): VanTally[] {
  const sums = PORTER.vans.map((): VanTally => ({
    carried: 0,
    thrown: 0,
    topples: 0,
    ducks: 0,
    score: 0,
    empty: 0,
    spilt: 0,
    good: 0,
  }));
  for (let i = 0; i < runs; i += 1) {
    playPorter(i * 7919 + 13, thumb).forEach((van, at) => {
      const sum = sums[at];
      if (sum === undefined) return;
      for (const key of Object.keys(sum) as (keyof VanTally)[]) sum[key] += van[key] / runs;
    });
  }
  return sums;
}
