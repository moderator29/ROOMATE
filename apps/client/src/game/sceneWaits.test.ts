import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLOCK,
  COMEDY_TUNING,
  EVICTION_NOTICE,
  FLAT_3B,
  TOUR,
  bitById,
  type InteractionVerb,
} from '@roomate/content';
import { buildObstacles, stepMovement, type MoverState } from '@roomate/sim';

/*
 * The flat as the page runs it, frame by frame, with no page: the loop's
 * animation frame is stepped by hand and the clock on the wall is ours.
 */
let nowMs = 0;
let frame: ((at: number) => void) | null = null;

beforeEach(() => {
  vi.resetModules();
  nowMs = 1000;
  frame = null;
  vi.stubGlobal('requestAnimationFrame', (run: (at: number) => void) => {
    frame = run;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    frame = null;
  });
  vi.stubGlobal('window', {
    location: { search: '' },
    setTimeout: () => 0,
    clearTimeout: () => undefined,
  });
  vi.stubGlobal('document', {
    hidden: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const OBSTACLES = buildObstacles(FLAT_3B);
const HALL = { x: 2, z: 2.6 };
const STEP = 1 / 20;
/** These play whole mornings of the real flat, so a busy machine gets longer. */
const PLAYED_MS = 180_000;
const CHORES: readonly InteractionVerb[] = ['wash', 'tidy', 'fold', 'dry', 'water'];

async function play(
  day: number,
  hour: number,
  seed: string,
  { touring = false, behindTheDoor = false, owing = false, energy = -1 } = {},
) {
  const { createLocalGame } = await import('./localGame.ts');
  const { useGameStore } = await import('./store.ts');
  const { useComedy } = await import('../state/comedy.ts');
  const { useProfile } = await import('../state/profile.ts');
  const { useShowcase } = await import('../comedy/showcase/useShowcase.ts');
  const { worldReady } = await import('../perf/worldLoad.ts');
  if (!behindTheDoor) worldReady();
  useProfile.setState({ welcome: { done: [], skipped: !touring } });
  const held = useGameStore.getState();
  useGameStore.setState({
    clock: { day, minuteOfDay: hour * 60 },
    needs: { ...held.needs, hunger: 40, ...(energy < 0 ? {} : { energy }) },
    household: {
      ...held.household,
      cleanliness: 50,
      ...(owing ? { balance: 0, rentPaidThroughDay: 0 } : {}),
    },
  });
  const game = createLocalGame({ spawn: HALL, playerId: 'boss', seed });
  game.start();
  let mover: MoverState = { ...HALL, facing: 0, speed: 0 };
  const run = (seconds: number, until: () => boolean = () => false): number => {
    for (let t = 0; t < seconds; t += STEP) {
      if (until()) return t;
      nowMs += STEP * 1000;
      frame?.(nowMs);
      mover = stepMovement(mover, game.autoWalk() ?? { x: 0, z: 0, run: false }, STEP, OBSTACLES);
      game.onMove(mover, STEP);
    }
    return seconds;
  };
  return {
    game,
    run,
    hud: () => useGameStore.getState(),
    scene: () => {
      const night = useShowcase.getState().run;
      if (night !== null) return night.title;
      const live = useComedy.getState().soloFlat?.desk.director.running ?? null;
      return live === null ? null : (bitById(live.bitId)?.title ?? live.bitId);
    },
  };
}

type Flat = Awaited<ReturnType<typeof play>>;

/** On the way to the job, or doing it. */
function busy(flat: Flat): boolean {
  return flat.game.autoWalk() !== null || flat.hud().action !== null;
}

/** Does chores off the wheel one after another; answers with what a scene cut into, if any. */
function choresUntilScene(flat: Flat): { readonly scene: string | null; readonly cut: boolean } {
  flat.run(COMEDY_TUNING.arrival.quietSeconds / 4);
  for (let job = 0; job < 40; job += 1) {
    flat.game.interactNearest(CHORES);
    if (!busy(flat)) return { scene: null, cut: false };
    flat.run(90, () => flat.scene() !== null || !busy(flat));
    /* He was at it until this very frame: whether the scene froze the job or dropped it, it cut in. */
    if (flat.scene() !== null) return { scene: flat.scene(), cut: true };
    /* A look at the wheel between jobs, sometimes longer than the flat's own breath. */
    flat.run(job % 3 === 2 ? 12 : 1);
    if (flat.scene() !== null) return { scene: flat.scene(), cut: false };
  }
  return { scene: null, cut: false };
}

describe('a job the player chose finishes before a scene starts', () => {
  it.each([
    [1, 14],
    [1, 19],
    [2, 9.5],
    [3, 12],
    [2, 1.5],
    [2, 2.9],
  ])(
    'day %d at %d: chores off the wheel are never cut into',
    async (day, hour) => {
      for (const seed of ['a', 'b', 'c']) {
        vi.resetModules();
        const met = choresUntilScene(await play(day, hour, seed));
        expect(met.cut, `${seed}: ${met.scene ?? 'no scene'}`).toBe(false);
      }
    },
    PLAYED_MS,
  );

  it('leaves him a breath, and then the opening he was promised still comes', async () => {
    const flat = await play(1, 19, 'a');
    flat.run(5);
    flat.game.interactNearest(CHORES);
    flat.run(90, () => !busy(flat));
    expect(flat.scene()).toBeNull();
    /* Sim minutes to real seconds at 90 seconds a sim hour. */
    const breath = COMEDY_TUNING.afterJobMinutes * 1.5;
    expect(flat.run(60, () => flat.scene() !== null)).toBeGreaterThan(breath - 0.2);
    expect(flat.scene()).not.toBeNull();
  });

  it('still wakes a sleeper for the night he was promised', async () => {
    const flat = await play(2, 2.5, 'a');
    flat.run(1);
    flat.game.interactNearest(['sleep']);
    flat.run(60, () => flat.hud().action !== null);
    expect(flat.hud().action).not.toBeNull();
    flat.run(60, () => flat.scene() !== null);
    expect(flat.scene()).toBe('The Midnight Snack');
  });
});

describe('a question that comes while his thumb is on the stick', () => {
  /** The opening he was promised, asked: the card is what `ComedyLayer` draws of this. */
  async function asked() {
    const flat = await play(1, 19, 'a');
    flat.run(60, () => flat.scene() !== null);
    const { useComedy } = await import('../state/comedy.ts');
    const { useComedyView } = await import('../comedy/useComedyView.ts');
    const { useWalking } = await import('../input/walking.ts');
    const waiting = () => useComedy.getState().soloFlat?.desk.director.running ?? null;
    const run = waiting();
    if (run === null) throw new Error('nobody asked him anything');
    const thumb = (walking: boolean): void => {
      useWalking.setState({ walking });
    };
    return {
      flat,
      thumb,
      ask: () => {
        useComedyView.getState().set({
          choice: { runId: run.runId, title: '', options: run.setup.choice?.options ?? [] },
        });
      },
      still: () => waiting()?.runId === run.runId,
      left: () => useComedyView.getState().answerIn,
    };
  }
  /** What he gets to answer in, in seconds: to read it, and then the desk's own wait. */
  const WHOLE =
    COMEDY_TUNING.choiceReadSeconds +
    (COMEDY_TUNING.choiceTimeoutMinutes * CLOCK.secondsPerSimHour) / 60;

  it('is never answered for him unseen, and opens with its whole time', async () => {
    const { flat, thumb, ask, still, left } = await asked();
    thumb(true);
    ask();
    flat.run(60);
    expect(still()).toBe(true);

    thumb(false);
    flat.run(STEP);
    expect(left()).toBeGreaterThanOrEqual(WHOLE - 2);
    flat.run(WHOLE - 3);
    expect(still()).toBe(true);
    flat.run(6);
    expect(still()).toBe(false);
  });

  it('is answered for him, as ever, when it stood on the screen all that time', async () => {
    const { flat, ask, still } = await asked();
    ask();
    flat.run(60);
    expect(still()).toBe(false);
  });
});

describe('a night in bed', () => {
  it.each(['a', 'b', 'c'])('%s: undisturbed, he is up within a minute, rested', async (seed) => {
    const flat = await play(1, 20, seed, { energy: 30 });
    flat.run(1);
    flat.game.interactNearest(['sleep']);
    flat.run(60, () => flat.hud().action !== null);
    expect(flat.hud().action).not.toBeNull();
    const lay = livedMinutes(flat);
    const inBed = flat.run(120, () => flat.hud().action === null);
    expect(flat.hud().action).toBeNull();
    expect(inBed).toBeLessThan(60);
    expect(livedMinutes(flat) - lay).toBeGreaterThan(410);
    expect(flat.hud().needs.energy).toBeGreaterThan(95);
  });
});

const LIFE_BEGAN = CLOCK.startDay * 1440 + CLOCK.startHour * 60;
const livedMinutes = (flat: Flat): number => {
  const { day, minuteOfDay } = flat.hud().clock;
  return day * 1440 + minuteOfDay - LIFE_BEGAN;
};
const somethingOpen = (flat: Flat): boolean =>
  flat.scene() !== null || flat.hud().pendingEvent !== null;
const SEEDS = ['a', 'b', 'c', 'd', 'e'];

describe('a brand new life, on the tour', () => {
  it(
    'touching nothing, he is left alone while the tour holds, and has his opening the moment it cannot',
    async () => {
      for (const seed of SEEDS) {
        vi.resetModules();
        const flat = await play(1, CLOCK.startHour, seed, { touring: true });
        const { useTourCard } = await import('../state/tourCard.ts');
        flat.run(5);
        expect(useTourCard.getState().card).toBe('move');
        flat.run(400, () => somethingOpen(flat));
        expect(livedMinutes(flat), seed).toBeGreaterThanOrEqual(TOUR.holdsUntilMinutes);
        expect(livedMinutes(flat), seed).toBeLessThan(TOUR.holdsUntilMinutes + 2);
        /* And no card is left standing beside the choice. */
        flat.run(0.2);
        expect(useTourCard.getState().card).toBeNull();
      }
    },
    PLAYED_MS,
  );

  it('behind the loading door his time has not begun, and no card stands on it', async () => {
    const flat = await play(1, CLOCK.startHour, 'a', { touring: true, behindTheDoor: true });
    const { useTourCard } = await import('../state/tourCard.ts');
    const { worldReady } = await import('../perf/worldLoad.ts');
    const behind = 60;
    flat.run(behind, () => useTourCard.getState().card !== null || somethingOpen(flat));
    expect(useTourCard.getState().card).toBeNull();
    expect(somethingOpen(flat)).toBe(false);
    const unseen = livedMinutes(flat);
    expect(unseen).toBeGreaterThan(behind / 1.5 - 1);
    worldReady();
    flat.run(1);
    expect(useTourCard.getState().card).toBe('move');
    flat.run(400, () => somethingOpen(flat));
    /* A hair under, for the sums of a thousand small steps. */
    expect(livedMinutes(flat) - unseen).toBeGreaterThan(TOUR.holdsUntilMinutes - 0.01);
    expect(livedMinutes(flat) - unseen).toBeLessThan(TOUR.holdsUntilMinutes + 2);
  });

  it(
    'doing chores all the while, nothing opens before the tour has let go',
    async () => {
      for (const seed of SEEDS) {
        vi.resetModules();
        const flat = await play(1, CLOCK.startHour, seed, { touring: true });
        flat.run(400, () => {
          if (!busy(flat)) flat.game.interactNearest(CHORES);
          return somethingOpen(flat) || livedMinutes(flat) >= TOUR.holdsUntilMinutes;
        });
        expect(somethingOpen(flat), seed).toBe(false);
      }
    },
    PLAYED_MS,
  );

  it('has the flat to himself for a moment after the last card, and then his opening', async () => {
    const flat = await play(1, CLOCK.startHour + 0.5, 'a', { touring: true });
    const { useProfile } = await import('../state/profile.ts');
    flat.run(70);
    expect(flat.scene()).toBeNull();
    for (const card of ['move', 'interact', 'needs'] as const)
      useProfile.getState().completeWelcomeStep(card);
    /* Sim minutes to real seconds at 90 seconds a sim hour. */
    const breath = TOUR.afterMinutes * 1.5;
    const waited = flat.run(200, () => flat.scene() !== null);
    expect(waited).toBeGreaterThan(breath - 0.3);
    expect(livedMinutes(flat)).toBeLessThan(TOUR.holdsUntilMinutes + 2);
  });

  it('replayed late in his life, the tour keeps nothing from him', async () => {
    const flat = await play(2, 2.9, 'a', { touring: true });
    flat.run(60, () => flat.scene() !== null);
    expect(flat.scene()).toBe('The Midnight Snack');
  });
});

describe('what the house puts to him', () => {
  /** Whether the house had something for him, and what he was at when it came. */
  async function acrossTheEvening(seed: string, working: boolean) {
    vi.resetModules();
    const flat = await play(3, CLOCK.phaseStart.evening - 0.1, seed);
    if (working) flat.game.interactNearest(CHORES);
    flat.run(20, () => flat.hud().pendingEvent !== null);
    let cut = false;
    flat.run(200, () => {
      const open = flat.hud().pendingEvent !== null;
      cut = open && busy(flat);
      return open;
    });
    return { event: flat.hud().pendingEvent?.title ?? null, cut };
  }

  it(
    'waits for the job he is at, and comes all the same',
    async () => {
      let came = 0;
      for (let i = 0; i < 12; i += 1) {
        const idle = await acrossTheEvening(`s${String(i)}`, false);
        const working = await acrossTheEvening(`s${String(i)}`, true);
        expect(working.cut, `s${String(i)}`).toBe(false);
        if (idle.event !== null) {
          came += 1;
          expect(working.event, `s${String(i)}`).toBe(idle.event);
        }
      }
      expect(came).toBeGreaterThan(0);
    },
    PLAYED_MS,
  );
});

describe('the 3am thief', () => {
  it('is fed by what he took: the meal is on his meter after the flat has gone on', async () => {
    const flat = await play(2, 2.5, 'a');
    const { useThings } = await import('../state/things.ts');
    const { useLarder } = await import('../screens/larder/larderStore.ts');
    const { useComedy } = await import('../state/comedy.ts');
    const { useShowcase } = await import('../comedy/showcase/useShowcase.ts');
    useLarder.getState().reset();
    useLarder.setState((held) => ({
      ...held,
      meals: [
        {
          id: -1,
          itemId: 'meal-pot-of-plenty-good',
          count: 1,
          place: 'stored',
          acquiredDay: 2,
          paidMinor: 0,
          stacks: false,
        },
      ],
      places: { '-1': 'chiller' },
    }));
    /* The kitchen is rebuilt from the bag whenever the bag moves. */
    useThings.setState((held) => ({ ...held }));
    flat.run(60, () => flat.scene() !== null);
    expect(flat.scene()).toBe('The Midnight Snack');
    const run = useShowcase.getState().run;
    if (run === null) throw new Error('no scene');
    const choice = run.options.find((option) => option.kind !== 'own-it');
    if (choice === undefined) throw new Error('no way to deny it');
    const before = flat.hud().needs.hunger;
    expect(useComedy.getState().answer(run.runId, choice.kind)).toBe(true);
    flat.run(1);
    expect(useLarder.getState().meals).toHaveLength(0);
    expect(flat.hud().needs.hunger).toBeGreaterThan(before + 15);
  });
});

describe('somebody who wants a word', () => {
  it('is heard at the door, and waits until his paws are free', async () => {
    const flat = await play(16, 10, 'a', { owing: true });
    flat.game.interactNearest(CHORES);
    expect(busy(flat)).toBe(true);
    const knocked = flat.run(90, () =>
      flat.hud().bubbles.some(({ text }) => text === EVICTION_NOTICE.coming),
    );
    expect(knocked).toBeLessThan(90);
    expect(busy(flat)).toBe(true);
    flat.run(90, () => !busy(flat) || flat.hud().confrontation !== null);
    expect(flat.hud().confrontation).toBeNull();
    const waited = flat.run(60, () => flat.hud().confrontation !== null);
    expect(flat.hud().confrontation?.def.id).toBe(EVICTION_NOTICE.id);
    expect(waited).toBeGreaterThan(1);
  });
});
