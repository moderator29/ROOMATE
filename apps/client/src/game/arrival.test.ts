import { describe, expect, it } from 'vitest';
import { CLOCK, COMEDY_TUNING, FLAT_3B } from '@roomate/content';
import { createAgents, createLandlord, createNeeds, createRng, emptyLarder } from '@roomate/sim';
import { arriveAt, justIn, stepArrival, stillArriving } from './arrival.ts';
import { openSoloComedy, tickSolo, type SoloFlat } from './soloComedy.ts';

const STEP = 0.25;
const { quietSeconds, walkedMetres } = COMEDY_TUNING.arrival;

interface NewPlayer {
  readonly walksAt: number;
  readonly coachDoneAt: number;
}

/** Plays a new player's default start and says when the first scene began, in seconds. */
function firstScene(seed: string, player: NewPlayer, forSeconds: number): number | null {
  let solo = openSoloComedy(seed);
  let arrival = arriveAt(0, 0);
  const agents = createAgents(FLAT_3B, createRng(7), 'boss').agents;
  for (let s = 0; s < forSeconds; s += STEP) {
    arrival = stepArrival(arrival, STEP, s >= player.walksAt ? 2 : 0, 0);
    const flat: SoloFlat = {
      clock: {
        day: CLOCK.startDay,
        minuteOfDay: CLOCK.startHour * 60 + (s * 60) / CLOCK.secondsPerSimHour,
      },
      seed: FLAT_3B.id,
      character: 'boss',
      needs: createNeeds(),
      agents,
      cleanliness: 80,
      landlord: createLandlord(),
      larder: emptyLarder(),
      arriving: stillArriving(arrival, s < player.coachDoneAt),
      busy: false,
    };
    const ran = tickSolo(solo, flat);
    solo = ran.solo;
    if (ran.turn.stages.some((stage) => stage.part === 'setup')) return s;
  }
  return null;
}

const SEEDS = Array.from({ length: 50 }, (_, i) => `player-${String(i)}`);

describe('no scene lands on a player who is still arriving', () => {
  it('waits for the quiet seconds, however soon they walked', () => {
    for (const seed of SEEDS) {
      const at = firstScene(seed, { walksAt: 0, coachDoneAt: 0 }, 120);
      if (at !== null) expect(at).toBeGreaterThan(quietSeconds - STEP);
    }
  });

  it('waits for the walk', () => {
    for (const seed of SEEDS) {
      expect(firstScene(seed, { walksAt: 999, coachDoneAt: 0 }, 120)).toBeNull();
      const at = firstScene(seed, { walksAt: 60, coachDoneAt: 0 }, 180);
      if (at !== null) expect(at).toBeGreaterThan(60);
    }
  });

  it("waits for the coach's first two steps", () => {
    for (const seed of SEEDS) {
      expect(firstScene(seed, { walksAt: 0, coachDoneAt: 999 }, 120)).toBeNull();
    }
  });

  it('opens each flat at a moment of its own', () => {
    const times = SEEDS.map((seed) => firstScene(seed, { walksAt: 5, coachDoneAt: 10 }, 600));
    const seen = times.filter((at) => at !== null);
    expect(seen.length).toBeGreaterThan(SEEDS.length / 2);
    expect(new Set(seen).size).toBeGreaterThan(15);
  });
});

describe('the arrival', () => {
  it('counts a walk only past the distance, and keeps it once walked', () => {
    const nudged = stepArrival(arriveAt(1, 1), 1, 1 + walkedMetres / 2, 1);
    expect(nudged.walked).toBe(false);
    const walked = stepArrival(nudged, 1, 1 + walkedMetres, 1);
    expect(walked.walked).toBe(true);
    expect(stepArrival(walked, 1, 1, 1).walked).toBe(true);
  });

  it('is just in until the quiet seconds are played', () => {
    expect(justIn(stepArrival(arriveAt(0, 0), quietSeconds - 0.1, 5, 5))).toBe(true);
    expect(justIn(stepArrival(arriveAt(0, 0), quietSeconds, 5, 5))).toBe(false);
  });
});
