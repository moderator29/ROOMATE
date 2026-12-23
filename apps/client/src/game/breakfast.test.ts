import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  afterBreakfast,
  BREAKFAST_FOOD,
  BREAKFAST_MISSION,
  BREAKFAST_HOUR,
  BREAKFAST_OPENS,
  breakfastTable,
  CLOCK,
  CORNER_SHOP,
  FLAT_3B,
  HOME_UNIT,
  MOVEMENT,
  PLAYABLE_CHARACTER_IDS,
  type CharacterId,
} from '@roomate/content';
import { buildObstacles, circleHitsBounds } from '@roomate/sim';

/*
 * A new raccoon's first morning, as the page runs it with no page: the loop's
 * animation frame is stepped by hand, what is saved is kept, and closing the
 * page is the same modules loaded again over the same storage.
 */
let nowMs = 0;
let frame: ((at: number) => void) | null = null;
const disk = new Map<string, string>();

beforeEach(() => {
  vi.stubEnv('VITE_BREAKFAST', 'on');
  disk.clear();
  nowMs = 1000;
  vi.stubGlobal('requestAnimationFrame', (run: (at: number) => void) => {
    frame = run;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    frame = null;
  });
  const localStorage = {
    getItem: (key: string) => disk.get(key) ?? null,
    setItem: (key: string, value: string) => disk.set(key, value),
    removeItem: (key: string) => disk.delete(key),
  };
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('window', {
    localStorage,
    location: { search: '' },
    setTimeout: () => 0,
    clearTimeout: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.stubGlobal('document', {
    hidden: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Opens the page over whatever is on the disk, and walks into the flat. */
async function open(playerId: CharacterId = 'boss') {
  vi.resetModules();
  frame = null;
  const { createLocalGame } = await import('./localGame.ts');
  const { useGameStore } = await import('./store.ts');
  const { useShowcase } = await import('../comedy/showcase/useShowcase.ts');
  const { useComedy } = await import('../state/comedy.ts');
  const { useStorySave } = await import('../state/storySave.ts');
  const { tellStory } = await import('../story/missions/bus.ts');
  await import('../story/missions/runner.ts');
  const { usePlayNet } = await import('../net/play/playStore.ts');
  const start = () => {
    const game = createLocalGame({ spawn: { x: 2, z: 2.6 }, playerId, seed: 'a' });
    game.start();
    return game;
  };
  const run = (seconds: number): void => {
    for (let t = 0; t < seconds; t += 0.05) {
      nowMs += 50;
      frame?.(nowMs);
    }
  };
  const scene = () => useShowcase.getState().run;
  const answer = (index = 0): void => {
    const now = scene();
    const choice = now?.options[index];
    if (now === null || choice === undefined) throw new Error('nothing was asked');
    expect(useComedy.getState().answer(now.runId, choice.kind)).toBe(true);
  };
  const over = (): void => {
    useShowcase.getState().close([5.9, 3.4]);
  };
  const phase = () => useComedy.getState().soloFlat?.breakfast;
  const active = () => useStorySave.getState().story.active;
  return { start, run, scene, answer, over, phase, active, tellStory, usePlayNet, useGameStore };
}

const bought = (item: string = BREAKFAST_FOOD[0]) =>
  ({ type: 'bought', place: CORNER_SHOP, count: 1, item }) as const;

describe('with the switch off', () => {
  it('a newcomer has the afternoon he has always had', async () => {
    vi.stubEnv('VITE_BREAKFAST', '');
    expect(BREAKFAST_OPENS).toBe(false);
    const flat = await open();
    flat.start();
    flat.run(1);
    expect(flat.scene()).toBeNull();
    expect(flat.active()).toBeNull();
    expect(flat.phase()).toBeNull();
    expect(Math.floor(flat.useGameStore.getState().clock.minuteOfDay / 60)).toBe(CLOCK.startHour);
  });
});

describe('the first morning', () => {
  it.each(PLAYABLE_CHARACTER_IDS)('opens the flat of %s at eight, on the question', async (id) => {
    const flat = await open(id);
    flat.start();
    flat.run(0.5);
    expect(Math.floor(flat.useGameStore.getState().clock.minuteOfDay / 60)).toBe(8);
    expect(flat.scene()?.play.kind).toBe('breakfast');
    expect(flat.scene()?.options).toHaveLength(4);
    flat.answer(1);
    expect(flat.phase()).toBe('errand');
    expect(flat.active()).toMatchObject({ id: BREAKFAST_MISSION, step: 0, opened: true });
  });

  it('is set behind the door, which waits for it, while the day does not begin', async () => {
    const flat = await open();
    const { useWorldLoad } = await import('../perf/worldLoad.ts');
    useWorldLoad.setState({ stage: 'files', veilUp: true });
    flat.start();
    flat.run(3);
    expect(flat.scene()?.play.kind).toBe('breakfast');
    expect(flat.useGameStore.getState().clock.minuteOfDay).toBe(BREAKFAST_HOUR * 60);
  });

  it('counts the three of them as met', async () => {
    const flat = await open();
    flat.start();
    flat.run(0.5);
    flat.answer();
    flat.over();
    flat.run(1);
    const { roommates } = flat.useGameStore.getState();
    expect(roommates.filter((one) => one.id !== 'boss').every((one) => one.met)).toBe(true);
  });

  it('is never seen by a save that has begun, which keeps its clock', async () => {
    const before = await open();
    const game = before.start();
    before.run(0.5);
    before.answer();
    game.stop();
    /* A save from before there was a breakfast: a day, and nothing of this. */
    const saved = JSON.parse(disk.get('roomate.flat.v1') ?? 'null') as Record<
      string,
      unknown
    > | null;
    disk.clear();
    if (saved === null) throw new Error('nothing was saved');
    disk.set(
      'roomate.flat.v1',
      JSON.stringify({ ...saved, comedy: undefined, clock: { day: 1, minuteOfDay: 900 } }),
    );
    const flat = await open();
    flat.start();
    flat.run(2);
    expect(flat.scene()?.play.kind).not.toBe('breakfast');
    expect(flat.useGameStore.getState().clock.minuteOfDay).toBeGreaterThanOrEqual(900);
    expect(flat.active()).toBeNull();
  });

  it('keeps the afternoon for two who start together', async () => {
    const flat = await open();
    flat.usePlayNet.setState({ hosting: true });
    flat.start();
    flat.run(1);
    expect(flat.scene()).toBeNull();
    expect(Math.floor(flat.useGameStore.getState().clock.minuteOfDay / 60)).toBe(14);
  });
});

describe('when the scene hands the flat over', () => {
  it.each(['boss', 'freeloader', 'nightowl'] as const)(
    'everybody stands clear of the furniture, and gets on with his day: %s',
    async (id) => {
      const flat = await open(id);
      flat.start();
      flat.run(0.5);
      const play = flat.scene()?.play;
      const table = breakfastTable(FLAT_3B.objects);
      if (play?.kind !== 'breakfast' || table === undefined) throw new Error('no breakfast');
      const { boxes } = buildObstacles(FLAT_3B);
      const places = afterBreakfast(play.cast, table);
      for (const { id: who, x, z } of places)
        for (const box of boxes)
          expect(circleHitsBounds(x, z, MOVEMENT.radius, box), `${who} is in something`).toBe(
            false,
          );
      const stood = flat.useGameStore.getState().agents.map((agent) => [agent.x, agent.z]);
      flat.answer();
      flat.over();
      flat.run(120);
      const now = flat.useGameStore.getState().agents.map((agent) => [agent.x, agent.z]);
      now.forEach((at, i) => {
        expect(at).not.toEqual(stood[i]);
      });
    },
  );
});

describe('a morning already gone', () => {
  it('has no breakfast in it', async () => {
    const flat = await open();
    flat.useGameStore.getState().patch({ clock: { day: 1, minuteOfDay: 13 * 60 } });
    flat.start();
    flat.run(1);
    expect(flat.scene()).toBeNull();
  });
});

describe('closing the page in the middle', () => {
  it('before the answer, comes back on the question', async () => {
    const before = await open();
    const game = before.start();
    before.run(20);
    game.stop();
    const flat = await open();
    flat.start();
    flat.run(0.5);
    expect(flat.scene()).toMatchObject({ play: { kind: 'breakfast' }, atQuestion: true });
    flat.answer(2);
    expect(flat.phase()).toBe('errand');
  });

  it('on the errand, comes back to the errand, and nothing else is funny till it is done', async () => {
    const before = await open();
    const game = before.start();
    before.run(0.5);
    before.answer();
    before.over();
    before.run(20);
    game.stop();
    const flat = await open();
    flat.start();
    flat.run(200);
    expect(flat.scene()).toBeNull();
    expect(flat.phase()).toBe('errand');
    expect(flat.active()?.id).toBe(BREAKFAST_MISSION);
  });
});

describe('the errand', () => {
  async function sent() {
    const flat = await open();
    const game = flat.start();
    flat.run(0.5);
    flat.answer();
    flat.over();
    flat.run(1);
    return { ...flat, game };
  }

  it.each(BREAKFAST_FOOD)(
    'comes home with %s, and the flat has the last word once',
    async (food) => {
      const flat = await sent();
      flat.tellStory(bought(food));
      expect(flat.active()?.step).toBe(2);
      flat.tellStory({ type: 'arrived', place: HOME_UNIT });
      expect(flat.active()).toBeNull();
      flat.run(1);
      expect(flat.scene()?.play.kind).toBe('breakfast-home');
      expect(flat.phase()).toBe('home');
      flat.over();
      flat.run(2);
      expect(flat.scene()).toBeNull();
    },
  );

  it('is home whenever he is, if the page was closed on the way', async () => {
    const before = await sent();
    before.tellStory(bought());
    before.run(20);
    before.game.stop();
    const flat = await open();
    flat.start();
    flat.tellStory({ type: 'arrived', place: HOME_UNIT });
    flat.run(1);
    expect(flat.scene()?.play.kind).toBe('breakfast-home');
  });

  it('teaches him nothing till he has walked, and then the stick is learned', async () => {
    const flat = await sent();
    const { worldReady } = await import('../perf/worldLoad.ts');
    const { useTourCard } = await import('../state/tourCard.ts');
    const { useProfile } = await import('../state/profile.ts');
    worldReady();
    flat.game.onMove({ x: 5.9, z: 3.4, facing: 0, speed: 0 }, 0.05);
    flat.run(5);
    expect(useTourCard.getState().card).toBeNull();
    expect(useProfile.getState().welcome.done).not.toContain('move');
    flat.game.onMove({ x: 4.2, z: 3.4, facing: 0, speed: 1 }, 0.05);
    flat.run(1);
    expect(useProfile.getState().welcome.done).toContain('move');
  });

  it('can be let go, and the flat never mentions it', async () => {
    const flat = await sent();
    const { useStoryRunner } = await import('../story/missions/runner.ts');
    expect(useStoryRunner.getState().abandon()).toBe(true);
    flat.run(2);
    expect(flat.scene()).toBeNull();
    expect(flat.phase()).toBeNull();
  });
});
