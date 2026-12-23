import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FLAT_3B, HOME_UNIT, SEED_DISTRICT } from '@roomate/content';
import { createHousehold, createNeeds } from '@roomate/sim';
import { worldReady } from '../perf/worldLoad.ts';
import { useComedy } from '../state/comedy.ts';
import { useProfile } from '../state/profile.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { createLocalGame } from './localGame.ts';
import { useGameStore } from './store.ts';

/* Long settled in: a newcomer's first minutes are quiet anyway (`arrival.test.ts`). */
vi.mock(import('./arrival.ts'), async (load) => ({
  ...(await load()),
  justIn: () => false,
  stillArriving: () => false,
}));

const FRAME_MS = 16;
let waiting: ((at: number) => void)[] = [];
let nowMs = 1000;

function run(frames: number): void {
  for (let i = 0; i < frames; i += 1) {
    nowMs += FRAME_MS;
    const due = waiting;
    waiting = [];
    for (const step of due) step(nowMs);
  }
}

const setups = (): readonly string[] =>
  useComedy
    .getState()
    .stages.filter((s) => s.part === 'setup')
    .map((s) => s.runId);

/** In the evening, when the flat has the most to say. */
function evening(): ReturnType<typeof createLocalGame> {
  worldReady();
  useProfile.setState({ welcome: { done: [], skipped: true } });
  useGameStore.setState({
    clock: { day: 2, minuteOfDay: 1080 },
    needs: createNeeds(),
    household: createHousehold(),
  });
  const game = createLocalGame({ spawn: { x: 8.55, z: 1.35 }, interior: FLAT_3B, seed: 'waits' });
  game.start();
  return game;
}

beforeEach(() => {
  waiting = [];
  vi.stubGlobal('requestAnimationFrame', (step: (at: number) => void) => waiting.push(step));
  vi.stubGlobal('cancelAnimationFrame', () => {
    waiting = [];
  });
  vi.stubGlobal('window', { location: { search: '' } });
  vi.stubGlobal('document', {
    hidden: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
  useComedy.getState().forgetSolo();
  usePlace.setState({ place: HOME_UNIT, aboard: null, placing: false });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  usePlace.setState({ place: HOME_UNIT, aboard: null, placing: false });
});

const OUT = {
  'on the train': { aboard: { kind: 'train', name: 'Market Row' } },
  'on the plane': { aboard: { kind: 'cabin', name: 'Saltmere Coast' } },
  'on the street': { place: SEED_DISTRICT },
  'behind a door': { placing: true },
} as const;

it.each(Object.entries(OUT))('starts nothing in the flat while they are %s', (_, out) => {
  usePlace.setState(out);
  const game = evening();
  run(4000);
  expect(setups()).toEqual([]);
  usePlace.setState({ place: HOME_UNIT, aboard: null, placing: false });
  run(4000);
  expect(setups().length, 'and it goes on when they are home').toBeGreaterThan(0);
  game.stop();
});

it('asks again, once, what they left unanswered', () => {
  const game = evening();
  const open = (): string | undefined =>
    useComedy.getState().soloFlat?.desk.director.running?.runId;
  /* The first bit that is theirs to answer: a roommate answers his own at once. */
  for (let i = 0; i < 60_000 && open() === undefined; i += 1) run(1);
  const asked = open();
  expect(asked).toBeDefined();
  const times = (): number => setups().filter((id) => id === asked).length;
  expect(times()).toBe(1);

  usePlace.setState({ aboard: { kind: 'train', name: 'Market Row' } });
  run(4000);
  expect(open()).toBe(asked);
  expect(times()).toBe(1);

  usePlace.setState({ aboard: null });
  run(200);
  expect(open()).toBe(asked);
  expect(times()).toBe(2);
  game.stop();
}, 30_000);
