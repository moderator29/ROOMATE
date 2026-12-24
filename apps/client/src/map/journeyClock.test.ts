/**
 * A journey costs the minutes it promised, and only those: whoever it was
 * begun by, watched or skipped, on the clock and in everything that lives by
 * it. The room's own clock used to run on underneath, so a promised 21 was 31.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FLAT_3B,
  HOME_UNIT,
  MARKET_BUILDING,
  TRAVEL_PLAYBACK,
  type NeedKey,
} from '@roomate/content';
import { createHousehold, createNeeds, passTime } from '@roomate/sim';
import { createLocalGame } from '../game/localGame.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import { useWorldLoad, worldReady } from '../perf/worldLoad.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { useTravel } from './travelStore.ts';

const PROMISED = 21;
const FRAME_MS = 50;
const FROM = 600;
const START = { clock: { day: 2, minuteOfDay: FROM }, needs: createNeeds() };

const waiting = new Map<number, (at: number) => void>();
let nowMs = 1000;
let nextFrame = 1;

/** So many real seconds on screen, the journey played the way the Go key plays it. */
function watch(seconds: number, playing = true): void {
  for (let left = seconds * 1000; left > 0; left -= FRAME_MS) {
    nowMs += FRAME_MS;
    const due = [...waiting.values()];
    waiting.clear();
    for (const step of due) step(nowMs);
    if (playing) useTravel.getState().tick(FRAME_MS / 1000);
  }
}

const flat = (): GameApi =>
  createLocalGame({ spawn: { x: 8.55, z: 1.35 }, interior: FLAT_3B, seed: 'journey' });
const minutes = (): number => {
  const { day, minuteOfDay } = useGameStore.getState().clock;
  return (day - START.clock.day) * 1440 + minuteOfDay - FROM;
};

function setOff(): void {
  useTravel
    .getState()
    .departOn(
      { to: MARKET_BUILDING, modeId: 'longwalk', coins: 0, minutes: PROMISED, distanceM: 900 },
      'test',
      START.clock,
      [],
    );
}

/** The screen swaps the game of the place he left for the one of the place he is in. */
function changeGames(left: GameApi): GameApi {
  const next = flat();
  left.stop();
  next.catchUp();
  next.start();
  return next;
}

beforeEach(() => {
  waiting.clear();
  vi.stubGlobal('requestAnimationFrame', (step: (at: number) => void) => {
    nextFrame += 1;
    waiting.set(nextFrame, step);
    return nextFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (frame: number) => {
    waiting.delete(frame);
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
  useGameStore.setState({ ...START, household: createHousehold() });
  usePlace.setState({ place: HOME_UNIT, crossing: null, placing: false });
  useTravel.setState({ journey: null, arrival: null, destination: null, ahead: false });
  worldReady();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The needs he would have after exactly the promised minutes, and nothing else. */
const NEEDS_AFTER = passTime({ ...START, household: createHousehold() }, PROMISED, 1).day.needs;

/** From the room he is in, by the Go key or by walking out of a door: both set off here. */
function byGo(end: () => void): GameApi {
  const left = flat();
  left.start();
  setOff();
  useTravel.getState().goAhead();
  const there = changeGames(left);
  end();
  return there;
}

describe('a journey of 21 minutes', () => {
  it.each([
    ['watched to its end', () => watch(3)],
    ['skipped', () => useTravel.getState().settle()],
    ['landing while the place is still coming, and long after', () => watch(20)],
  ])('is 21 on the clock by Go or by a door, %s', (_, end) => {
    const there = byGo(end);
    expect(usePlace.getState().place).toBe(MARKET_BUILDING);
    expect(minutes()).toBeCloseTo(PROMISED, 5);
    const { needs } = useGameStore.getState();
    for (const [need, after] of Object.entries(NEEDS_AFTER))
      expect(needs[need as NeedKey], need).toBeCloseTo(after, 5);
    there.stop();
  });

  it('is 21 when it lands between one place going and the next one starting', () => {
    const left = flat();
    left.start();
    setOff();
    useTravel.getState().goAhead();
    const there = flat();
    useTravel.getState().settle();
    left.stop();
    there.catchUp();
    there.start();
    expect(minutes()).toBeCloseTo(PROMISED, 5);
    there.stop();
  });

  it('is 21 within one place, where nothing is swapped', () => {
    const game = flat();
    game.start();
    setOff();
    watch(3);
    expect(minutes()).toBeGreaterThanOrEqual(PROMISED);
    game.stop();
    /* What is over it is the room's own time since he got there. */
    const since = ((3 - useTravel.getState().playbackSeconds) * 1000) / 1500;
    expect(minutes()).toBeLessThan(PROMISED + since + 0.2);
  });

  it.each([
    ['watched', () => watch(3)],
    ['skipped', () => useTravel.getState().settle()],
  ])('is 21 on the map, %s', (_, end) => {
    const under = flat();
    under.start();
    under.stop();
    const before = minutes();
    setOff();
    end();
    expect(minutes() - before).toBeCloseTo(PROMISED, 5);
  });

  it('starts the clock again the moment the door opens', () => {
    const there = byGo(() => watch(3));
    usePlace.getState().settle();
    watch(3, false);
    expect(minutes()).toBeGreaterThan(PROMISED + 1.5);
    there.stop();
  });

  it('never leaves it standing: not when the journey is dropped, nor when the place will not come', () => {
    const game = flat();
    game.start();
    setOff();
    useTravel.getState().acknowledge();
    watch(3, false);
    expect(minutes()).toBeGreaterThan(1.5);
    game.stop();

    const there = byGo(() => watch(3));
    const at = minutes();
    /* The door is stuck, and he takes the way back. */
    usePlace.getState().goBack();
    expect(usePlace.getState().place).toBe(HOME_UNIT);
    usePlace.getState().settle();
    watch(3, false);
    expect(minutes()).toBeGreaterThan(at + 1.5);
    there.stop();
  });
});

describe('how long it is watched', () => {
  it.each([1, 6, 11, 21, 60, 240])('%i minutes play in two real seconds at the most', (long) => {
    useTravel
      .getState()
      .departOn(
        { to: MARKET_BUILDING, modeId: 'walk', coins: 0, minutes: long, distanceM: 100 },
        'test',
        START.clock,
        [],
      );
    const { playbackSeconds } = useTravel.getState();
    expect(playbackSeconds).toBeLessThanOrEqual(2);
    expect(playbackSeconds).toBeGreaterThanOrEqual(TRAVEL_PLAYBACK.minRealSeconds);
  });

  it('gets the place ready from the moment he sets off, not when he arrives', () => {
    setOff();
    useTravel.getState().goAhead();
    expect(useTravel.getState().journey?.phase).toBe('travelling');
    expect(usePlace.getState().place).toBe(MARKET_BUILDING);
    expect(useWorldLoad.getState().stage).toBe('code');
  });
});
