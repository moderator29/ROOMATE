import { describe, expect, it } from 'vitest';
import {
  BREAKFAST_MISSION,
  CHAPTERS,
  CORNER_SHOP,
  HOME_UNIT,
  MARKET_BUILDING,
  SQUARE_PLACE,
  TAB_DECISION,
  type ChapterDef,
} from '@roomate/content';
import {
  abandonMission,
  beginQuietly,
  canChoose,
  claimReward,
  createStoryState,
  currentObjective,
  markOpened,
  nextMission,
  objectiveProgress,
  optionCost,
  pendingDecision,
  reconcileStory,
  reportStory,
  startMission,
  talkTarget,
  waitingOnHour,
  type StoryEvent,
  type StoryState,
} from './missions.js';

const NOON = 12;

/** Start whatever is offered and skip its opening, as the screen would. */
function begin(state: StoryState, chapters: readonly ChapterDef[] = CHAPTERS): StoryState {
  const offered = nextMission(state, chapters, NOON);
  if (offered === null) throw new Error('nothing offered');
  const started = startMission(state, chapters, offered.id, NOON);
  if (!started.ok) throw new Error(started.reason);
  return markOpened(started.state);
}

function report(state: StoryState, event: StoryEvent): StoryState {
  return reportStory(state, CHAPTERS, event, 'gymbro').state;
}

describe('offering missions', () => {
  it('offers the first mission of chapter one to a new story, and only that', () => {
    const fresh = createStoryState();
    expect(nextMission(fresh, CHAPTERS, NOON)?.id).toBe('c1-key-and-note');
  });

  it('offers nothing while a mission is in hand', () => {
    const busy = begin(createStoryState());
    expect(nextMission(busy, CHAPTERS, NOON)).toBeNull();
    expect(startMission(busy, CHAPTERS, 'c1-fridge', NOON)).toEqual({ ok: false, reason: 'busy' });
  });

  it('refuses to start a mission out of order', () => {
    const refused = startMission(createStoryState(), CHAPTERS, 'c1-tab', NOON);
    expect(refused).toEqual({ ok: false, reason: 'not-offered' });
  });

  it('holds a mission written for the day until the hour suits it', () => {
    const before: StoryState = {
      ...createStoryState(),
      done: ['c1-key-and-note', 'c1-fridge', 'c1-tab'],
    };
    expect(nextMission(before, CHAPTERS, 3)).toBeNull();
    expect(waitingOnHour(before, CHAPTERS, 3)?.id).toBe('c1-finding-people');
    expect(nextMission(before, CHAPTERS, 9)?.id).toBe('c1-finding-people');
    expect(waitingOnHour(before, CHAPTERS, 9)).toBeNull();
  });
});

describe('progress', () => {
  it('counts nothing before the opening scene has played', () => {
    const offered = startMission(createStoryState(), CHAPTERS, 'c1-key-and-note', NOON);
    if (!offered.ok) throw new Error('not started');
    const step = reportStory(
      offered.state,
      CHAPTERS,
      { type: 'talked', character: 'boss' },
      'gymbro',
    );
    expect(step.moved).toBe(false);
  });

  it('never asks the player to talk to themselves', () => {
    const state = begin(createStoryState());
    const objective = currentObjective(state, CHAPTERS);
    if (objective === null) throw new Error('no objective');
    expect(talkTarget(objective, 'boss')).toBe('billpayer');
    expect(talkTarget(objective, 'gymbro')).toBe('boss');
    const self = reportStory(state, CHAPTERS, { type: 'talked', character: 'boss' }, 'boss');
    expect(self.moved).toBe(false);
  });

  it('ignores the wrong event and moves on the right one', () => {
    let state = begin(createStoryState());
    state = report(state, { type: 'arrived', place: MARKET_BUILDING });
    expect(state.active?.step).toBe(0);
    const step = reportStory(
      state,
      CHAPTERS,
      { type: 'talked', character: 'freeloader' },
      'gymbro',
    );
    expect(step.finishedMission?.id).toBe('c1-key-and-note');
    expect(step.state.done).toEqual(['c1-key-and-note']);
    expect(step.state.owed).toEqual(['c1-key-and-note']);
    expect(step.state.flags).toContain('read-the-note');
    expect(step.state.trust['boss>you']).toBe(5);
  });

  it('runs objectives in order: buying before arriving counts for nothing', () => {
    let state = begin({ ...createStoryState(), done: ['c1-key-and-note'] });
    state = report(state, { type: 'bought', place: MARKET_BUILDING, count: 1 });
    expect(state.active).toMatchObject({ step: 0, count: 0 });
    state = report(state, { type: 'arrived', place: MARKET_BUILDING });
    expect(state.active).toMatchObject({ step: 1, count: 0 });
    expect(objectiveProgress(state, CHAPTERS)).toEqual({ done: 0, total: 1 });
    state = report(state, { type: 'bought', place: CORNER_SHOP, count: 1 });
    expect(state.active?.step).toBe(1);
    state = report(state, { type: 'bought', place: MARKET_BUILDING, count: 2 });
    expect(state.active).toBeNull();
    expect(state.done).toContain('c1-fridge');
  });
});

describe('decisions', () => {
  function atTheTab(): StoryState {
    let state = begin({ ...createStoryState(), done: ['c1-key-and-note', 'c1-fridge'] });
    state = report(state, { type: 'arrived', place: CORNER_SHOP });
    return state;
  }

  it('prices the paid option before the tap and the free one at nothing', () => {
    expect(optionCost(CHAPTERS, TAB_DECISION, 'pay')).toBeGreaterThan(0);
    expect(optionCost(CHAPTERS, TAB_DECISION, 'home')).toBe(0);
    expect(optionCost(CHAPTERS, TAB_DECISION, 'nonsense')).toBe(0);
  });

  it('records the choice and its consequences, and finishes the mission', () => {
    const step = reportStory(
      atTheTab(),
      CHAPTERS,
      { type: 'chose', decision: TAB_DECISION, option: 'home' },
      'gymbro',
    );
    expect(step.chosen?.id).toBe('home');
    expect(step.state.choices[TAB_DECISION]).toBe('home');
    expect(step.state.flags).toEqual(expect.arrayContaining(['tab-home', 'knows-the-tab']));
    expect(step.state.trust['billpayer>you']).toBe(10);
    expect(step.finishedMission?.id).toBe('c1-tab');
  });

  it('says a decision will land before any coins move, and only then', () => {
    const before = begin({ ...createStoryState(), done: ['c1-key-and-note', 'c1-fridge'] });
    expect(pendingDecision(before, CHAPTERS)).toBeNull();
    expect(canChoose(before, CHAPTERS, TAB_DECISION, 'pay')).toBe(false);
    const asked = atTheTab();
    expect(pendingDecision(asked, CHAPTERS)?.id).toBe(TAB_DECISION);
    expect(canChoose(asked, CHAPTERS, TAB_DECISION, 'pay')).toBe(true);
    expect(canChoose(asked, CHAPTERS, TAB_DECISION, 'run')).toBe(false);
    expect(canChoose(asked, CHAPTERS, 'other', 'pay')).toBe(false);
    const answered = report(asked, { type: 'chose', decision: TAB_DECISION, option: 'pay' });
    expect(canChoose(answered, CHAPTERS, TAB_DECISION, 'pay')).toBe(false);
    expect(pendingDecision(answered, CHAPTERS)).toBeNull();
  });

  it('refuses an option the decision does not have', () => {
    const step = reportStory(
      atTheTab(),
      CHAPTERS,
      { type: 'chose', decision: TAB_DECISION, option: 'run' },
      'gymbro',
    );
    expect(step.moved).toBe(false);
  });
});

describe('rewards are owed, then paid, never twice', () => {
  it('claims once and refuses the second claim', () => {
    let state = begin(createStoryState());
    state = report(state, { type: 'talked', character: 'billpayer' });
    const first = claimReward(state, 'c1-key-and-note');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.state.owed).toEqual([]);
    expect(first.state.paid).toEqual(['c1-key-and-note']);
    expect(claimReward(first.state, 'c1-key-and-note').ok).toBe(false);
  });

  it('cannot claim a mission that was never finished', () => {
    expect(claimReward(createStoryState(), 'c1-fridge').ok).toBe(false);
  });
});

describe('checkpoints, cancelling and resuming', () => {
  it('lets a player leave an abandonable mission and offers it again from its start', () => {
    let state = begin({ ...createStoryState(), done: ['c1-key-and-note'] });
    state = report(state, { type: 'arrived', place: MARKET_BUILDING });
    const left = abandonMission(state, CHAPTERS);
    expect(left.ok).toBe(true);
    if (!left.ok) return;
    expect(left.state.active).toBeNull();
    expect(nextMission(left.state, CHAPTERS, NOON)?.id).toBe('c1-fridge');
  });

  it('refuses to abandon a mission written as one you cannot leave', () => {
    expect(abandonMission(begin(createStoryState()), CHAPTERS).ok).toBe(false);
  });

  it('round-trips through JSON exactly, which is what the save is', () => {
    let state = begin({ ...createStoryState(), done: ['c1-key-and-note'] });
    state = report(state, { type: 'arrived', place: MARKET_BUILDING });
    const loaded = JSON.parse(JSON.stringify(state)) as StoryState;
    expect(loaded).toEqual(state);
    const after = report(loaded, { type: 'bought', place: MARKET_BUILDING, count: 1 });
    expect(after.done).toContain('c1-fridge');
  });

  it('drops a mission in hand that no longer exists and clamps a step past the end', () => {
    const ghost: StoryState = {
      ...createStoryState(),
      active: { id: 'gone', step: 0, count: 0, opened: true },
    };
    expect(reconcileStory(ghost, CHAPTERS).active).toBeNull();
    const long: StoryState = {
      ...createStoryState(),
      done: ['c1-key-and-note'],
      active: { id: 'c1-fridge', step: 9, count: 3, opened: true },
    };
    expect(reconcileStory(long, CHAPTERS).active).toMatchObject({ step: 1, count: 0 });
  });
});

describe('breakfast: a mission the flat begins itself', () => {
  const sent = (): StoryState => beginQuietly(createStoryState(), CHAPTERS, BREAKFAST_MISSION);
  const cereal: StoryEvent = {
    type: 'bought',
    place: CORNER_SHOP,
    count: 1,
    item: 'breakfast-cereal',
  };

  it('is never offered, and holds everything else until breakfast is home', () => {
    expect(nextMission(createStoryState(), CHAPTERS, NOON)?.id).toBe('c1-key-and-note');
    let state = sent();
    expect(state.active).toEqual({ id: BREAKFAST_MISSION, step: 0, count: 0, opened: true });
    expect(nextMission(state, CHAPTERS, NOON)).toBeNull();
    state = report(state, { type: 'arrived', place: CORNER_SHOP });
    state = report(state, cereal);
    expect(nextMission(state, CHAPTERS, NOON)).toBeNull();
    state = report(state, { type: 'arrived', place: HOME_UNIT });
    expect(state.done).toEqual([BREAKFAST_MISSION]);
    expect(state.owed).toEqual([]);
    expect(nextMission(state, CHAPTERS, NOON)?.id).toBe('c1-key-and-note');
  });

  it('counts breakfast from any shop, and nothing that is not breakfast', () => {
    const elsewhere = report(sent(), { ...cereal, place: MARKET_BUILDING });
    expect(elsewhere.active?.step).toBe(2);
    const candle = report(sent(), { ...cereal, item: 'scented-candle' });
    expect(candle.active?.step).toBe(0);
    const unnamed = report(sent(), { type: 'bought', place: CORNER_SHOP, count: 1 });
    expect(unnamed.active?.step).toBe(0);
  });

  it('can be let go, and the story goes on without it', () => {
    const left = abandonMission(sent(), CHAPTERS);
    expect(left.ok).toBe(true);
    if (left.ok) expect(nextMission(left.state, CHAPTERS, NOON)?.id).toBe('c1-key-and-note');
  });

  it('never takes the place of what is in hand, and never comes twice', () => {
    const busy = begin(createStoryState());
    expect(beginQuietly(busy, CHAPTERS, BREAKFAST_MISSION)).toBe(busy);
    const done = { ...createStoryState(), done: [BREAKFAST_MISSION] };
    expect(beginQuietly(done, CHAPTERS, BREAKFAST_MISSION)).toBe(done);
    const offered = createStoryState();
    expect(beginQuietly(offered, CHAPTERS, 'c1-key-and-note')).toBe(offered);
  });
});

describe('chapter one, end to end', () => {
  it('plays from the note to the knock and owes every reward once', () => {
    let state = begin(createStoryState());
    state = report(state, { type: 'talked', character: 'boss' });
    state = begin(state);
    state = report(state, { type: 'arrived', place: MARKET_BUILDING });
    state = report(state, { type: 'bought', place: MARKET_BUILDING, count: 1 });
    state = begin(state);
    state = report(state, { type: 'arrived', place: CORNER_SHOP });
    state = report(state, { type: 'chose', decision: TAB_DECISION, option: 'pay' });
    state = begin(state);
    state = report(state, { type: 'arrived', place: SQUARE_PLACE });
    state = begin(state);
    state = report(state, { type: 'arrived', place: HOME_UNIT });
    expect(state.done).toHaveLength(5);
    expect(state.owed).toHaveLength(5);
    expect(state.flags).toContain('chapter-1-done');
    expect(state.flags).toContain('tab-paid');
    expect(nextMission(state, CHAPTERS, NOON)).toBeNull();
  });
});

describe('the story hears the flat: did and paid', () => {
  const base = CHAPTERS[0]?.missions.find((mission) => mission.quiet !== true);
  if (base === undefined) throw new Error('chapter one has no mission');
  const chores: ChapterDef = {
    number: 9,
    title: 'Chores',
    line: '',
    missions: [
      {
        ...base,
        id: 'c9-chores',
        chapter: 9,
        order: 1,
        trigger: { after: null },
        objectives: [
          { kind: 'do', id: 'wash', verb: 'wash', targets: ['sink'], label: 'Wash up' },
          { kind: 'pay', id: 'rent', payments: ['rent'], label: 'Pay the rent' },
        ],
      },
    ],
  };
  const start = (): StoryState => begin(createStoryState(), [chores]);
  const hear = (state: StoryState, event: StoryEvent): StoryState =>
    reportStory(state, [chores], event, 'gymbro').state;

  it('counts a verb only on the object it asks for', () => {
    const wrong = hear(start(), { type: 'did', verb: 'wash', target: 'bath' });
    expect(wrong.active?.step).toBe(0);
    const right = hear(start(), { type: 'did', verb: 'wash', target: 'sink' });
    expect(right.active?.step).toBe(1);
  });

  it('counts only a real payment of the kind it asks for', () => {
    const washed = hear(start(), { type: 'did', verb: 'wash', target: 'sink' });
    const bill = hear(washed, { type: 'paid', payment: 'bill', amountMinor: 500, note: 'Power' });
    expect(bill.done).toEqual([]);
    const nothing = hear(washed, { type: 'paid', payment: 'rent', amountMinor: 0, note: 'Rent' });
    expect(nothing.done).toEqual([]);
    const paid = hear(washed, { type: 'paid', payment: 'rent', amountMinor: 1200, note: 'Rent' });
    expect(paid.done).toEqual(['c9-chores']);
  });
});
