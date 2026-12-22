/**
 * The activity store keeps the money rules: the wallet pays before a session
 * is marked paid, a short purse moves nothing, the same press charges once,
 * and a prize or a refund is in the purse before it is announced.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { activityById, coins, type ActivityDef } from '@roomate/content';
import { createNeeds, sessionStage, simMinute } from '@roomate/sim';
import { parseActivity, useActivity } from './activity.ts';
import { useProfile } from './profile.ts';

const NOON = { day: 2, minuteOfDay: 12 * 60 };
const NOW = simMinute(NOON);
const FRESH = createNeeds({ energy: 80, hygiene: 80, hunger: 80, social: 50, sanity: 50 });
const OPEN = { takenSeats: 0, storm: false };

function def(id: string): ActivityDef {
  const found = activityById(id);
  if (found === undefined) throw new Error(`no activity ${id}`);
  return found;
}

function openWith(coinsMinor: number): void {
  useActivity.getState().reset();
  useProfile.setState({ coinsMinor, name: 'Scrapper' });
}

describe('the activity store', () => {
  beforeEach(() => {
    openWith(coins(500));
  });

  it('takes the price from the purse before the session is marked paid', () => {
    const gym = def('gym-workout');
    const got = useActivity.getState().join(gym.id, NOON, FRESH, 'press-1', OPEN);
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.chargedMinor).toBe(gym.priceMinor);
    expect(useProfile.getState().coinsMinor).toBe(coins(500) - gym.priceMinor);
    const held = useActivity.getState().session;
    expect(held?.paid).toBe(true);
    expect(held === null ? null : sessionStage(held, NOW + 1)).toBe('active');
  });

  it('refuses a short purse with a sentence, and moves nothing', () => {
    const gym = def('gym-workout');
    openWith(gym.priceMinor - 1);
    const got = useActivity.getState().join(gym.id, NOON, FRESH, 'press-1', OPEN);
    expect(got.ok).toBe(false);
    if (got.ok) return;
    expect(got.line).toMatch(/[a-z]/);
    expect(useProfile.getState().coinsMinor).toBe(gym.priceMinor - 1);
    expect(useActivity.getState().session).toBeNull();
  });

  it('charges once for a press that arrives twice', () => {
    const gym = def('gym-workout');
    const first = useActivity.getState().join(gym.id, NOON, FRESH, 'one-press', OPEN);
    const again = useActivity.getState().join(gym.id, NOON, FRESH, 'one-press', OPEN);
    expect(first.ok && again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.repeat).toBe(true);
    expect(again.chargedMinor).toBe(0);
    expect(useProfile.getState().coinsMinor).toBe(coins(500) - gym.priceMinor);
  });

  it('refuses a second booking while one is held, and charges nothing for it', () => {
    useActivity.getState().join('gym-workout', NOON, FRESH, 'press-1', OPEN);
    const before = useProfile.getState().coinsMinor;
    const got = useActivity.getState().join('lane-swim', NOON, FRESH, 'press-2', OPEN);
    expect(got.ok).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(before);
  });

  it('starts a free activity without touching the purse', () => {
    const got = useActivity.getState().join('basketball', NOON, FRESH, 'press-1', OPEN);
    expect(got.ok).toBe(true);
    expect(useProfile.getState().coinsMinor).toBe(coins(500));
    expect(useActivity.getState().session?.paid).toBe(true);
  });

  it('completes: collects once, adds practice, and frees the player to book again', () => {
    const gym = def('gym-workout');
    useActivity.getState().join(gym.id, NOON, FRESH, 'press-1', OPEN);
    const end = useActivity.getState().session?.endsAt ?? 0;
    expect(useActivity.getState().finish(end - 1, NOON, null).ok).toBe(false);
    const done = useActivity.getState().finish(end, NOON, null);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(useActivity.getState().skills.fitness).toBe(done.reward.practice);
    expect(useActivity.getState().finish(end, NOON, null).ok).toBe(false);
    const next = useActivity.getState().join('lane-swim', NOON, FRESH, 'press-2', OPEN);
    expect(next.ok).toBe(true);
  });

  it('puts a prize in the purse before it says so, and only on the grade it is for', () => {
    const bowling = def('bowling');
    const at = { day: 2, minuteOfDay: 11 * 60 };
    let paidOnce = false;
    for (let seed = 0; seed < 30 && !paidOnce; seed += 1) {
      openWith(coins(500));
      useActivity.setState({ rng: { seed } });
      useActivity.getState().join(bowling.id, at, FRESH, `press-${String(seed)}`, OPEN);
      const end = useActivity.getState().session?.endsAt ?? 0;
      const before = useProfile.getState().coinsMinor;
      const done = useActivity.getState().finish(end, at, null);
      if (!done.ok) throw new Error(done.line);
      expect(useProfile.getState().coinsMinor).toBe(before + done.prizePaidMinor);
      if (done.reward.grade === 'great') {
        expect(done.prizePaidMinor).toBe(bowling.prize?.minor);
        paidOnce = true;
      } else {
        expect(done.prizePaidMinor).toBe(0);
      }
    }
    expect(paidOnce).toBe(true);
  });

  it('refunds a cancelled slot into the purse', () => {
    const lanes = def('bowling');
    const at = { day: 2, minuteOfDay: 12 * 60 + 5 };
    useActivity.getState().join(lanes.id, at, FRESH, 'press-1', OPEN);
    expect(useProfile.getState().coinsMinor).toBe(coins(500) - lanes.priceMinor);
    const gone = useActivity.getState().leave(simMinute(at) + 1, at, false);
    expect(gone.ok).toBe(true);
    if (!gone.ok) return;
    expect(gone.refundedMinor).toBe(lanes.priceMinor);
    expect(useProfile.getState().coinsMinor).toBe(coins(500));
    expect(useActivity.getState().session).toBeNull();
  });

  it('lands a jump, then grades it on the landing', () => {
    const at = { day: 2, minuteOfDay: 9 * 60 };
    useActivity.getState().join('parachute-tandem', at, FRESH, 'press-1', OPEN);
    const startsAt = useActivity.getState().session?.startsAt ?? 0;
    expect(useActivity.getState().leave(startsAt + 20, at, true).ok).toBe(false);
    useActivity.getState().land(startsAt + 110);
    const done = useActivity.getState().finish(startsAt + 110, at, 'decent');
    expect(done.ok).toBe(true);
    expect(useActivity.getState().skills.sky).toBe(def('parachute-tandem').practice);
  });

  it('reads back nothing from a save that is not one', () => {
    expect(parseActivity({ session: { activityId: 'teleport' } }).session).toBeNull();
    expect(parseActivity('nonsense').skills).toEqual({});
    expect(
      parseActivity({ session: null, skills: { sky: 50, hacking: 9 }, rng: { seed: 1 } }).skills,
    ).toEqual({ sky: 50 });
  });

  it('keeps the practice in a save whose activity is no longer in the game', () => {
    for (const activityId of ['sky-gym', 'sky-pool', 'jog-loop', 'picnic', 'beach-day', 'cinema']) {
      const saved = parseActivity({
        session: {
          activityId,
          requestId: 'press-1',
          bookedAt: 10,
          startsAt: 10,
          endsAt: 70,
          endedAt: null,
          early: false,
          priceMinor: 0,
          paid: true,
          settled: false,
        },
        skills: { fitness: 40 },
        rng: { seed: 7 },
      });
      expect(saved.session, activityId).toBeNull();
      expect(saved.skills, activityId).toEqual({ fitness: 40 });
      expect(saved.rng.seed).toBe(7);
    }
  });
});
