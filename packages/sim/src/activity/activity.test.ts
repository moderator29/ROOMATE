import { describe, expect, it } from 'vitest';
import { ACTIVITY, activityById, activityMinutes, coins, type ActivityDef } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { createNeeds } from '../needs/needs.js';
import {
  activityGain,
  bookActivity,
  currentBeat,
  gradeFor,
  landSession,
  leaveActivity,
  markPaid,
  nextStart,
  rebaseSession,
  sessionProgress,
  sessionStage,
  settleActivity,
  type ActivitySession,
  type BookInput,
} from './session.js';
import { addPractice, levelIn, levelProgress, skillLevel } from './skill.js';

const FRESH = createNeeds({ energy: 80, hygiene: 80, hunger: 80, social: 50, sanity: 50 });
const NOON = { day: 2, minuteOfDay: 12 * 60 };
const NOON_MINUTE = 1440 + 12 * 60;
const RNG = createRng(7);

function def(id: string): ActivityDef {
  const found = activityById(id);
  if (found === undefined) throw new Error(`no activity ${id}`);
  return found;
}

function ask(over: Partial<BookInput> = {}): BookInput {
  return {
    activityId: 'gym-workout',
    requestId: 'press-1',
    now: NOON,
    needs: FRESH,
    purseMinor: coins(500),
    skills: {},
    current: null,
    takenSeats: 0,
    storm: false,
    ...over,
  };
}

function booked(over: Partial<BookInput> = {}): ActivitySession {
  const done = bookActivity(ask(over));
  if (!done.ok) throw new Error(done.reason);
  return done.session;
}

describe('the desk', () => {
  it('quotes the price and hands back a session that is not paid yet', () => {
    const done = bookActivity(ask());
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.chargeMinor).toBe(def('gym-workout').priceMinor);
    expect(done.session.paid).toBe(false);
    expect(sessionStage(done.session, NOON_MINUTE)).toBe('unpaid');
  });

  it('refuses a purse one coin short, and books at exactly the price', () => {
    const price = def('gym-workout').priceMinor;
    const short = bookActivity(ask({ purseMinor: price - 1 }));
    expect(short).toEqual({ ok: false, reason: 'short' });
    expect(bookActivity(ask({ purseMinor: price })).ok).toBe(true);
  });

  it('marks a free activity paid at booking, since nothing is owed', () => {
    const session = booked({ activityId: 'basketball', purseMinor: 0 });
    expect(session.priceMinor).toBe(0);
    expect(session.paid).toBe(true);
  });

  it('refuses in its stated order', () => {
    expect(bookActivity(ask({ activityId: 'skydiving-on-a-bus' }))).toEqual({
      ok: false,
      reason: 'unknown-activity',
    });
    const held = markPaid(booked());
    expect(bookActivity(ask({ current: held }))).toEqual({ ok: false, reason: 'already-in' });
    expect(bookActivity(ask({ activityId: 'parachute-solo' }))).toEqual({
      ok: false,
      reason: 'needs-skill',
    });
    expect(bookActivity(ask({ activityId: 'basketball', storm: true }))).toEqual({
      ok: false,
      reason: 'weather',
    });
    expect(bookActivity(ask({ activityId: 'gym-workout', storm: true })).ok).toBe(true);
    expect(bookActivity(ask({ now: { day: 2, minuteOfDay: 3 * 60 } }))).toEqual({
      ok: false,
      reason: 'closed',
    });
    expect(bookActivity(ask({ takenSeats: def('gym-workout').seats }))).toEqual({
      ok: false,
      reason: 'full',
    });
    expect(bookActivity(ask({ needs: createNeeds({ energy: 5 }) }))).toEqual({
      ok: false,
      reason: 'too-tired',
    });
  });

  it('opens the solo jump once a tandem has made sky level one', () => {
    const tandem = def('parachute-tandem');
    const skills = addPractice({}, 'sky', tandem.practice);
    expect(levelIn(skills, 'sky')).toBeGreaterThanOrEqual(1);
    expect(bookActivity(ask({ activityId: 'parachute-solo', skills })).ok).toBe(true);
  });

  it('puts a slotted activity in the next slot, and a walk-up now', () => {
    const walkUp = booked();
    expect(walkUp.startsAt).toBe(NOON_MINUTE);
    const lanes = booked({ activityId: 'bowling', now: { day: 2, minuteOfDay: 12 * 60 + 5 } });
    expect(lanes.startsAt).toBe(1440 + 12 * 60 + 30);
    expect(lanes.endsAt - lanes.startsAt).toBe(activityMinutes(def('bowling')));
  });

  it('never starts a walk-up that would run past closing', () => {
    const gym = def('gym-workout');
    const late = 1440 + 22 * 60 - activityMinutes(gym) + 1;
    expect(nextStart(gym, late)).toBeNull();
    expect(nextStart(gym, late - 1)).toBe(late - 1);
  });
});

describe('pay before the session', () => {
  it('an unpaid session never starts and moves no needs', () => {
    const session = booked();
    const later = session.startsAt + 10;
    expect(sessionStage(session, later)).toBe('unpaid');
    expect(currentBeat(session, later)).toBeNull();
    expect(activityGain(session, session.startsAt, session.endsAt)).toEqual({});
    expect(
      settleActivity({ session, now: session.endsAt, rng: RNG, skills: {}, landing: null }),
    ).toEqual({ ok: false, reason: 'unpaid' });
  });

  it('a paid session runs its beats in order, then finishes', () => {
    const session = markPaid(booked());
    const gym = def('gym-workout');
    let at = session.startsAt;
    gym.beats.forEach((beat, index) => {
      expect(currentBeat(session, at)?.index).toBe(index);
      expect(currentBeat(session, at)?.beat.id).toBe(beat.id);
      at += beat.minutes;
    });
    expect(at).toBe(session.endsAt);
    expect(sessionStage(session, session.endsAt - 1)).toBe('active');
    expect(sessionStage(session, session.endsAt)).toBe('finished');
    expect(sessionProgress(session, session.endsAt)).toBe(1);
  });

  it('spreads the whole effect over the session, to the point', () => {
    const session = markPaid(booked());
    const gym = def('gym-workout');
    const mid = session.startsAt + 13;
    const first = activityGain(session, session.startsAt - 30, mid);
    const second = activityGain(session, mid, session.endsAt + 30);
    for (const [key, whole] of Object.entries(gym.needs)) {
      const k = key as keyof typeof gym.needs;
      expect((first[k] ?? 0) + (second[k] ?? 0)).toBeCloseTo(whole ?? 0, 6);
    }
  });
});

describe('finishing', () => {
  it('settles once, grades from the seed, and the same seed gives the same grade', () => {
    const session = markPaid(booked());
    const input = { session, now: session.endsAt, rng: RNG, skills: {}, landing: null };
    const a = settleActivity(input);
    const b = settleActivity(input);
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(a.reward.grade).toBe(b.reward.grade);
    expect(a.session.settled).toBe(true);
    expect(a.reward.skill).toBe('fitness');
    expect(a.reward.practice).toBe(
      Math.round(def('gym-workout').practice * ACTIVITY.gradeFactor[a.reward.grade]),
    );
    expect(settleActivity({ ...input, session: a.session })).toEqual({
      ok: false,
      reason: 'nothing-owed',
    });
  });

  it('refuses to settle a session still running', () => {
    const session = markPaid(booked());
    expect(
      settleActivity({ session, now: session.endsAt - 1, rng: RNG, skills: {}, landing: null }),
    ).toEqual({ ok: false, reason: 'not-finished' });
  });

  it('pays a prize only at the grade the house sets', () => {
    const bowling = def('bowling');
    expect(bowling.prize).not.toBeNull();
    const session = markPaid(
      booked({ activityId: 'bowling', now: { day: 2, minuteOfDay: 11 * 60 } }),
    );
    let sawPrize = false;
    let sawNone = false;
    for (let seed = 0; seed < 40; seed += 1) {
      const done = settleActivity({
        session,
        now: session.endsAt,
        rng: createRng(seed),
        skills: {},
        landing: null,
      });
      if (!done.ok) throw new Error(done.reason);
      if (done.reward.grade === 'great') {
        expect(done.reward.prizeMinor).toBe(bowling.prize?.minor);
        sawPrize = true;
      } else {
        expect(done.reward.prizeMinor).toBe(0);
        sawNone = true;
      }
    }
    expect(sawPrize && sawNone).toBe(true);
  });

  it('makes a great grade likelier with skill', () => {
    expect(gradeFor(0.6, 0)).toBe('decent');
    expect(gradeFor(0.6, 2)).toBe('great');
    expect(gradeFor(0.1, 0)).toBe('rough');
    expect(gradeFor(0.1, 5)).toBe('decent');
  });

  it('grades a jump on its landing, and gives the whole effect there', () => {
    const tandem = def('parachute-tandem');
    const session = markPaid(
      booked({ activityId: 'parachute-tandem', now: { day: 2, minuteOfDay: 9 * 60 } }),
    );
    /* A jump runs past its planned length until it lands. */
    expect(sessionStage(session, session.endsAt + 20)).toBe('active');
    expect(activityGain(session, session.startsAt, session.endsAt)).toEqual({});
    const landed = landSession(session, session.endsAt + 3);
    expect(sessionStage(landed, session.endsAt + 3)).toBe('finished');
    expect(
      settleActivity({
        session: landed,
        now: landed.endedAt ?? 0,
        rng: RNG,
        skills: {},
        landing: null,
      }),
    ).toEqual({ ok: false, reason: 'not-finished' });
    const done = settleActivity({
      session: landed,
      now: landed.endedAt ?? 0,
      rng: RNG,
      skills: {},
      landing: 'great',
    });
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    const factor = ACTIVITY.gradeFactor.great;
    expect(done.reward.needDeltas.sanity).toBeCloseTo(
      (tandem.needs.sanity ?? 0) + (tandem.finishBonus.sanity ?? 0) * factor,
    );
  });
});

describe('leaving', () => {
  it('refunds a cancelled booking before the start where the venue does', () => {
    const lanes = markPaid(
      booked({ activityId: 'bowling', now: { day: 2, minuteOfDay: 12 * 60 + 5 } }),
    );
    const gone = leaveActivity(lanes, lanes.startsAt - 1, false);
    expect(gone).toEqual({
      ok: true,
      session: null,
      refundMinor: lanes.priceMinor,
      way: 'cancelled',
    });
  });

  it('never refunds an unpaid booking, since nothing was taken', () => {
    const lanes = booked({ activityId: 'bowling', now: { day: 2, minuteOfDay: 12 * 60 + 5 } });
    const gone = leaveActivity(lanes, lanes.startsAt - 1, false);
    expect(gone.ok && gone.refundMinor).toBe(0);
  });

  it('leaving during keeps the gain so far, forfeits the rest, and refunds nothing', () => {
    const session = markPaid(booked());
    const at = session.startsAt + 10;
    const left = leaveActivity(session, at, false);
    expect(left.ok).toBe(true);
    if (!left.ok || left.session === null) return;
    expect(left.refundMinor).toBe(0);
    expect(left.way).toBe('left-early');
    expect(sessionStage(left.session, at)).toBe('settled');
    expect(
      settleActivity({ session: left.session, now: at, rng: RNG, skills: {}, landing: null }),
    ).toEqual({ ok: false, reason: 'nothing-owed' });
  });

  it('cannot leave a jump once the plane is up', () => {
    const session = markPaid(
      booked({ activityId: 'parachute-tandem', now: { day: 2, minuteOfDay: 9 * 60 } }),
    );
    expect(leaveActivity(session, session.startsAt + 20, true)).toEqual({
      ok: false,
      reason: 'airborne',
    });
  });

  it('holds the door on a finished session until it is collected', () => {
    const session = markPaid(booked());
    expect(leaveActivity(session, session.endsAt, false)).toEqual({
      ok: false,
      reason: 'not-finished',
    });
  });
});

describe('the clock going back', () => {
  it('keeps a session in its place when a reload restarts the clock', () => {
    const session = markPaid(booked());
    const moved = rebaseSession(session, 600);
    expect(moved).not.toBeNull();
    if (moved === null) return;
    expect(moved.endsAt - moved.startsAt).toBe(session.endsAt - session.startsAt);
    expect(moved.bookedAt).toBe(600);
    expect(rebaseSession(session, session.bookedAt + 5)).toBeNull();
  });
});

describe('skills', () => {
  it('reads levels off the thresholds and never loses practice', () => {
    expect(skillLevel(0)).toBe(0);
    expect(skillLevel(ACTIVITY.skillLevels[1] ?? 0)).toBe(1);
    expect(skillLevel(1_000_000)).toBe(ACTIVITY.skillLevels.length - 1);
    expect(levelProgress(0)).toBe(0);
    expect(levelProgress(1_000_000)).toBe(1);
    const half = ((ACTIVITY.skillLevels[1] ?? 0) + (ACTIVITY.skillLevels[2] ?? 0)) / 2;
    expect(levelProgress(half)).toBeCloseTo(0.5);
    const book = addPractice({}, 'ball', 30);
    expect(addPractice(book, 'ball', -10)).toBe(book);
  });
});
