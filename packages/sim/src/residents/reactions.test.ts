import { describe, expect, it } from 'vitest';
import { RESIDENT_REACT as R, residentById } from '@roomate/content';
import {
  createReactions,
  holdsGrudge,
  stepReactions,
  type PlayerOnFoot,
  type ReactingPerson,
  type Reaction,
  type ReactionState,
} from './reactions.js';

function person(id: string, over: Partial<ReactingPerson> = {}): ReactingPerson {
  const def = residentById(id);
  if (def === undefined) throw new Error(id);
  return { def, x: 0, z: 0, facing: 0, doing: 'browse', seated: false, ...over };
}

const DT = 0.05;

/** Runs the street for some seconds, and returns every gesture seen, in order, by person. */
function run(
  state: ReactionState,
  people: readonly ReactingPerson[],
  player: (t: number) => PlayerOnFoot | null,
  seconds: number,
  minute = 1000,
): {
  state: ReactionState;
  seen: Record<string, string[]>;
  last: ReadonlyMap<string, Reaction>;
  said: string[];
} {
  const seen: Record<string, string[]> = {};
  const said: string[] = [];
  let last: ReadonlyMap<string, Reaction> = new Map();
  for (let t = 0; t < seconds; t += DT) {
    const step = stepReactions(state, { dt: DT, minute, player: player(t), people });
    state = step.state;
    last = step.reactions;
    for (const [id, reaction] of last) {
      const list = (seen[id] ??= []);
      if (reaction.gesture !== null && list[list.length - 1] !== reaction.gesture)
        list.push(reaction.gesture);
      if (reaction.gesture !== null && reaction.say !== null && !said.includes(reaction.say))
        said.push(reaction.say);
    }
  }
  return { state, seen, last, said };
}

const standing = (x: number, z: number): PlayerOnFoot => ({ x, z, speed: 0, heading: 0 });

describe('being noticed', () => {
  it('looks up, then says hello once, and not again that afternoon', () => {
    const people = [person('influencer')];
    const first = run(createReactions(), people, () => standing(0, 3), 6);
    expect(first.seen['influencer']).toEqual(['notice', 'wave']);
    expect(first.state.memory['influencer']?.hellos).toBe(1);
    const again = run(first.state, people, () => standing(0, 3), 20, 1030);
    expect(again.seen['influencer']).toEqual([]);
  });

  it('knows you by the third visit', () => {
    const def = residentById('influencer');
    const people = [person('influencer')];
    let state = createReactions();
    const said: string[] = [];
    for (let visit = 0; visit < 3; visit += 1) {
      const seen = run(state, people, () => standing(0, 3), 6, 1000 + visit * 1440);
      state = seen.state;
      said.push(...seen.said);
    }
    expect(def?.lines.hello).toContain(said[0]);
    expect(def?.lines.known).toContain(said[2]);
  });

  it('does not wake a sleeper by walking past, and is not seen from behind', () => {
    const asleep = run(
      createReactions(),
      [person('student', { doing: 'nap', seated: true })],
      () => standing(0, 2),
      5,
    );
    expect(asleep.seen['student']).toEqual([]);
    const behind = run(createReactions(), [person('influencer')], () => standing(0, -3), 5);
    expect(behind.seen['influencer']).toEqual([]);
  });

  it('gives one hello at a time', () => {
    const people = [
      person('influencer'),
      person('meterreader', { x: 1.5 }),
      person('rider', { x: -1.5 }),
    ];
    let state = createReactions();
    for (let t = 0; t < 20; t += DT) {
      const step = stepReactions(state, { dt: DT, minute: 1000, player: standing(0, 3), people });
      state = step.state;
      const waving = [...step.reactions.values()].filter((one) => one.gesture === 'wave');
      expect(waving.length).toBeLessThanOrEqual(1);
    }
    expect(Object.values(state.memory).every((one) => one.hellos === 1)).toBe(true);
    expect(Object.keys(state.memory)).toHaveLength(3);
  });
});

describe('mischief', () => {
  const runInto = (t: number): PlayerOnFoot => ({
    x: 0,
    z: 4 - t * 3.5,
    speed: 3.5,
    heading: Math.PI,
  });

  it('jumps, objects, turns heads near by, and is remembered', () => {
    const people = [
      person('shopkeeper'),
      person('server', { x: 3 }),
      person('meterreader', { x: 30 }),
    ];
    const hit = run(createReactions(), people, runInto, 3);
    expect(hit.seen['shopkeeper']).toEqual(expect.arrayContaining(['startle', 'object']));
    expect(hit.seen['server']).toContain('witness');
    expect(hit.seen['meterreader']).toEqual([]);
    expect(holdsGrudge(hit.state.memory['shopkeeper'], 1000)).toBe(true);
    /* The next day: no wave, and a line that says why. */
    const next = run(
      { ...hit.state, people: {} },
      [person('shopkeeper')],
      () => standing(0, 3),
      6,
      2440,
    );
    expect(next.seen['shopkeeper']).toEqual(['notice']);
    expect(residentById('shopkeeper')?.lines.wary).toContain(next.said[0]);
    /* And forgiven after that. */
    expect(holdsGrudge(hit.state.memory['shopkeeper'], 1000 + R.grudgeDays * 1440)).toBe(false);
  });

  /** Straight across in front of him, `ahead` metres out. */
  const across =
    (ahead: number) =>
    (t: number): PlayerOnFoot => ({ x: 3 - t, z: ahead, speed: 1, heading: -Math.PI / 2 });

  it('has the sweeper tell you off for walking through his pile, once, and sigh at what is left', () => {
    const people = [person('caretaker', { doing: 'sweep' })];
    const over = run(createReactions(), people, across(R.pileAheadM), 9);
    const seen = over.seen['caretaker'] ?? [];
    expect(seen.filter((one) => one === 'object')).toHaveLength(1);
    expect(seen.indexOf('sigh')).toBe(seen.indexOf('object') + 1);
  });

  it('leaves him alone when you walk round it', () => {
    const people = [person('caretaker', { doing: 'sweep' })];
    const round = run(createReactions(), people, across(R.pileAheadM + R.overWorkM + 0.2), 9);
    expect(round.seen['caretaker']).not.toContain('object');
    expect(round.last.get('caretaker')?.pile).toBe(1);
  });

  it('spreads the pile under your feet, and he sweeps it all up again', () => {
    const people = [person('caretaker', { doing: 'sweep' })];
    const over = run(createReactions(), people, across(R.pileAheadM), 5);
    expect(over.last.get('caretaker')?.pile).toBeCloseTo(R.pileLeft);
    const gone = run(over.state, people, () => standing(20, 20), R.objectS + R.sighS);
    const part = gone.last.get('caretaker')?.pile ?? 0;
    expect(part).toBeLessThan(0.4);
    const after = run(gone.state, people, () => standing(20, 20), R.resweepS);
    expect(after.last.get('caretaker')?.pile).toBe(1);
  });

  it('steps out of the way of somebody walking straight at them, and back', () => {
    const people = [person('influencer')];
    const coming = (t: number): PlayerOnFoot => ({
      x: 0.1,
      z: 4 - t * 1.4,
      speed: 1.4,
      heading: Math.PI,
    });
    const during = run(createReactions(), people, coming, 2.4);
    const aside = during.last.get('influencer')?.aside ?? { x: 0, z: 0 };
    expect(Math.abs(aside.x)).toBeGreaterThan(0.3);
    const after = run(during.state, people, (t) => coming(t + 2.4), 6);
    const back = after.last.get('influencer')?.aside ?? { x: 1, z: 1 };
    expect(Math.hypot(back.x, back.z)).toBeLessThan(0.05);
  });
});
