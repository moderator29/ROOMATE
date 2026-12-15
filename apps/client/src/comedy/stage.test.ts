import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ComedyStage } from '@roomate/sim';

vi.stubGlobal('window', globalThis);
vi.mock('./stings.ts', () => ({ playSting: vi.fn() }));

const { useGameStore } = await import('../game/store.ts');
const { useComedyView } = await import('./useComedyView.ts');
const { playSting } = await import('./stings.ts');
const { answer, readMs, receiveStage, replayLast, setHarnessAnswer, stopComedy } =
  await import('./stage.ts');

const RUN = 'd3-1140-missing-milk';

const SETUP: ComedyStage = {
  runId: RUN,
  bitId: 'missing-milk',
  part: 'setup',
  directions: [
    { atMs: 0, ms: 900, beat: 'move', who: 'local', to: { kind: 'door' }, pace: 'sneak' },
    { atMs: 900, ms: 1200, beat: 'say', who: 'boss', line: 'Who finished the milk?', tone: 'loud' },
    { atMs: 2100, ms: 1100, beat: 'catchCam', on: 'local' },
    { atMs: 2100, ms: 400, beat: 'sting', sting: 'catch' },
    { atMs: 3200, ms: 0, beat: 'choice', chooserId: 'local' },
  ],
  choice: {
    chooserId: 'local',
    options: [
      { kind: 'own-it', label: 'Own it' },
      { kind: 'excuse', label: 'The cat did it' },
    ],
    timeoutMinutes: 20,
  },
};

const OUTCOME: ComedyStage = {
  runId: RUN,
  bitId: 'missing-milk',
  part: 'outcome',
  directions: [
    {
      atMs: 0,
      ms: 1200,
      beat: 'say',
      who: 'boss',
      line: 'Milk Monster strikes again.',
      tone: 'calm',
    },
    {
      atMs: 1200,
      ms: 0,
      beat: 'chip',
      who: 'local',
      chip: { kind: 'nickname', name: 'Milk Monster' },
    },
    { atMs: 1200, ms: 0, beat: 'chip', who: 'local', chip: { kind: 'patience', up: false } },
  ],
};

describe('the comedy stage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.setState({
      roommates: [{ id: 'boss', name: 'Boss' }] as never,
      clock: { ...useGameStore.getState().clock, day: 3, minuteOfDay: 1140 },
    });
    useComedyView.setState({ nicknames: [], episodes: {}, chat: [], last: null });
  });

  afterEach(() => {
    stopComedy();
    setHarnessAnswer(null);
    vi.useRealTimers();
  });

  it("plays the setup in order and holds on the player's choice", async () => {
    receiveStage(SETUP);
    await vi.advanceTimersByTimeAsync(950);
    expect(useComedyView.getState().bubbles.map((b) => [b.actorId, b.tone])).toEqual([
      ['boss', 'shout'],
    ]);
    await vi.advanceTimersByTimeAsync(1200);
    expect(useComedyView.getState().catchCam).toBe('local');
    expect(playSting).toHaveBeenCalledWith('catch');
    await vi.advanceTimersByTimeAsync(1100);
    expect(useComedyView.getState().catchCam).toBeNull();
    expect(useComedyView.getState().choice?.options).toHaveLength(2);
    expect(useComedyView.getState().choice?.title).toBe('The Milk Situation');
  });

  it('sends the answer, closes the sheet at once, then plays the outcome', async () => {
    const sent: string[] = [];
    setHarnessAnswer((runId, choice) => {
      sent.push(`${runId}:${choice}`);
      receiveStage(OUTCOME);
      return true;
    });
    receiveStage(SETUP);
    await vi.advanceTimersByTimeAsync(3300);
    answer('own-it');
    expect(sent).toEqual([`${RUN}:own-it`]);
    expect(useComedyView.getState().choice).toBeNull();
    await vi.advanceTimersByTimeAsync(readMs('Milk Monster strikes again.', 1200) + 50);
    const state = useComedyView.getState();
    expect(state.chips.map((c) => c.chip.kind)).toEqual(['nickname', 'patience']);
    expect(state.nicknames).toEqual([{ who: 'local', name: 'Milk Monster', day: 3 }]);
    expect(state.episodes[3]?.title).toBe('The Milk Situation');
    expect(state.clipOffer).toBe(true);
    expect(state.last?.replay.stages.map((s) => s.part)).toEqual(['setup', 'outcome']);
    expect(state.chat.map((post) => [post.from, post.text])).toEqual([
      ['boss', 'Milk Monster strikes again.'],
      ['boss', 'Calling You "Milk Monster" from now on.'],
    ]);
  });

  it('replays the last bit without asking or keeping anything', async () => {
    setHarnessAnswer(() => {
      receiveStage(OUTCOME);
      return true;
    });
    receiveStage(SETUP);
    await vi.advanceTimersByTimeAsync(3300);
    answer('own-it');
    await vi.advanceTimersByTimeAsync(5000);
    useComedyView.setState({ chips: [] });
    const chat = useComedyView.getState().chat.length;

    const done = replayLast();
    expect(useComedyView.getState().replaying).toBe(true);
    await vi.advanceTimersByTimeAsync(12_000);
    await done;
    const state = useComedyView.getState();
    expect(state.replaying).toBe(false);
    expect(state.choice).toBeNull();
    expect(state.chips).toEqual([]);
    expect(state.chat).toHaveLength(chat);
  });

  it('closes the sheet when the engine answers for a player who ran the clock out', async () => {
    receiveStage(SETUP);
    await vi.advanceTimersByTimeAsync(3300);
    expect(useComedyView.getState().choice).not.toBeNull();
    receiveStage(OUTCOME);
    await vi.advanceTimersByTimeAsync(10);
    expect(useComedyView.getState().choice).toBeNull();
  });

  it("opens no sheet when the choice is somebody else's", async () => {
    receiveStage({
      ...SETUP,
      directions: [{ atMs: 0, ms: 0, beat: 'choice', chooserId: 'boss' }],
      choice: { chooserId: 'boss', options: SETUP.choice?.options ?? [], timeoutMinutes: 20 },
    });
    await vi.advanceTimersByTimeAsync(10);
    expect(useComedyView.getState().choice).toBeNull();
  });
});
