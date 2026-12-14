/**
 * The player's activity: booked, paid, under way, finished, collected. And
 * the practice they have built up doing things.
 *
 * Every rule is in `packages/sim/src/activity`; this keeps the one session
 * the player holds, saves it so a reload does not lose a booked slot, and
 * moves coins through the wallet. **The session is marked paid only after
 * the wallet took the price**, a prize or refund is announced only after the
 * wallet credited it, and a repeated press (the same request id) charges
 * nothing more. The Mend's store is the pattern, with the bill moved to the
 * door.
 */

import { create } from 'zustand';
import { z } from 'zod';
import {
  ACTIVITY,
  ACTIVITY_COPY,
  SKILL_IDS,
  activityById,
  isActivityId,
  type ActivityGrade,
  type ActivityId,
} from '@roomate/content';
import {
  addPractice,
  bookActivity,
  createRng,
  credit,
  debit,
  landSession,
  leaveActivity,
  markPaid,
  openWallet,
  rebaseSession,
  seedFromString,
  settleActivity,
  type ActivityReward,
  type ActivitySession,
  type Needs,
  type RngState,
  type SkillBook,
  type WalletClock,
} from '@roomate/sim';
import { useProfile } from './profile.ts';

const STORAGE_KEY = 'roomate.activity.v1';

const sessionSchema = z.object({
  activityId: z.custom<ActivityId>((value) => typeof value === 'string' && isActivityId(value)),
  requestId: z.string().min(1).max(64),
  bookedAt: z.number().int().min(0),
  startsAt: z.number().int().min(0),
  endsAt: z.number().int().min(0),
  endedAt: z.number().int().min(0).nullable(),
  early: z.boolean(),
  priceMinor: z.number().int().min(0),
  paid: z.boolean(),
  settled: z.boolean(),
});

const savedSchema = z.object({
  session: sessionSchema.nullable(),
  skills: z.record(z.string(), z.number().int().min(0)),
  rng: z.object({ seed: z.number().int().min(0) }),
});

interface Saved {
  readonly session: ActivitySession | null;
  readonly skills: SkillBook;
  readonly rng: RngState;
}

const FRESH: Saved = { session: null, skills: {}, rng: createRng(seedFromString(ACTIVITY.seed)) };

/** Only the skills that exist survive a save; anything else in it is dropped. */
function skillsFrom(stored: Readonly<Record<string, number>>): SkillBook {
  let book: SkillBook = {};
  for (const skill of SKILL_IDS) {
    const practice = stored[skill];
    if (practice !== undefined) book = addPractice(book, skill, practice);
  }
  return book;
}

export function parseActivity(stored: unknown): Saved {
  const result = savedSchema.safeParse(stored);
  if (!result.success) return FRESH;
  return {
    session: result.data.session,
    skills: skillsFrom(result.data.skills),
    rng: result.data.rng,
  };
}

function read(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? FRESH : parseActivity(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: no session, never a crash. */
    return FRESH;
  }
}

function write(saved: Saved): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    /* Nothing worth saying in front of a player. */
  }
}

function playerWallet(): ReturnType<typeof openWallet> {
  const profile = useProfile.getState();
  return openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
}

export type ActivityRefusal = { readonly ok: false; readonly line: string };

export interface JoinAnswer {
  readonly ok: true;
  readonly line: string;
  readonly session: ActivitySession;
  /** What left the purse for this press. Zero for a free activity or a repeat. */
  readonly chargedMinor: number;
  /** The same press arrived twice: the first booking stands and nothing more moved. */
  readonly repeat: boolean;
}

export interface FinishAnswer {
  readonly ok: true;
  readonly line: string;
  readonly reward: ActivityReward;
  /** The prize that actually landed in the purse; zero when there was none. */
  readonly prizePaidMinor: number;
}

export interface LeaveAnswer {
  readonly ok: true;
  readonly line: string;
  /** The refund that actually landed in the purse. */
  readonly refundedMinor: number;
}

export interface JoinOptions {
  /** Seats other players hold in the slot. The local game has none. */
  readonly takenSeats: number;
  /** Storm or rough sea at the venue. */
  readonly storm: boolean;
}

export interface ActivityStore {
  readonly session: ActivitySession | null;
  readonly skills: SkillBook;
  readonly rng: RngState;
  /**
   * Book and pay. The wallet is debited first; only then is the session
   * paid. Session times are `simMinute` of `at`, the Mend's time line.
   */
  readonly join: (
    activityId: string,
    at: WalletClock,
    needs: Needs,
    requestId: string,
    options: JoinOptions,
  ) => JoinAnswer | ActivityRefusal;
  /** The jump touched down. */
  readonly land: (nowMinute: number) => void;
  /** Collect a finished session: the grade, the practice and any prize. */
  readonly finish: (
    nowMinute: number,
    at: WalletClock,
    landing: ActivityGrade | null,
  ) => FinishAnswer | ActivityRefusal;
  /** Walk out. A refund before the start lands in the purse before it is said. */
  readonly leave: (
    nowMinute: number,
    at: WalletClock,
    airborne: boolean,
  ) => LeaveAnswer | ActivityRefusal;
  /** The clock moved: a reload that restarted it keeps the session in place. */
  readonly tick: (nowMinute: number) => void;
  readonly reset: () => void;
}

export const useActivity = create<ActivityStore>((set, get) => {
  const keep = (next: Saved): void => {
    write(next);
    set({ session: next.session, skills: next.skills, rng: next.rng });
  };
  const saved = (): Saved => ({ session: get().session, skills: get().skills, rng: get().rng });

  return {
    ...read(),

    join: (activityId, at, needs, requestId, options) => {
      const held = get().session;
      if (held !== null && held.requestId === requestId && !held.settled) {
        return {
          ok: true,
          line: ACTIVITY_COPY.booked,
          session: held,
          chargedMinor: 0,
          repeat: true,
        };
      }
      const profile = useProfile.getState();
      const done = bookActivity({
        activityId,
        requestId,
        now: at,
        needs,
        purseMinor: profile.coinsMinor,
        skills: get().skills,
        current: held !== null && held.settled ? null : held,
        takenSeats: options.takenSeats,
        storm: options.storm,
      });
      if (!done.ok) return { ok: false, line: ACTIVITY_COPY.refusal[done.reason] };
      let session = done.session;
      if (done.chargeMinor > 0) {
        const name = activityById(activityId)?.name ?? '';
        const moved = debit(playerWallet(), done.chargeMinor, 'spend', name, at);
        if (!moved.ok) return { ok: false, line: moved.reason };
        profile.addCoins(-done.chargeMinor);
        session = markPaid(session);
      }
      keep({ ...saved(), session });
      return {
        ok: true,
        line: done.chargeMinor > 0 ? ACTIVITY_COPY.booked : ACTIVITY_COPY.started,
        session,
        chargedMinor: done.chargeMinor,
        repeat: false,
      };
    },

    land: (nowMinute) => {
      const session = get().session;
      if (session === null || session.endedAt !== null) return;
      keep({ ...saved(), session: landSession(session, nowMinute) });
    },

    finish: (nowMinute, at, landing) => {
      const session = get().session;
      if (session === null) return { ok: false, line: ACTIVITY_COPY.refusal['nothing-owed'] };
      const done = settleActivity({
        session,
        now: nowMinute,
        rng: get().rng,
        skills: get().skills,
        landing,
      });
      if (!done.ok) return { ok: false, line: ACTIVITY_COPY.refusal[done.reason] };
      let prizePaidMinor = 0;
      if (done.reward.prizeMinor > 0) {
        const name = activityById(session.activityId)?.name ?? '';
        const moved = credit(playerWallet(), done.reward.prizeMinor, 'earn', name, at);
        if (moved.ok) {
          useProfile.getState().addCoins(done.reward.prizeMinor);
          prizePaidMinor = done.reward.prizeMinor;
        }
      }
      const skills =
        done.reward.skill === null
          ? get().skills
          : addPractice(get().skills, done.reward.skill, done.reward.practice);
      keep({ session: done.session, skills, rng: done.rng });
      return {
        ok: true,
        line: ACTIVITY_COPY.grade[done.reward.grade],
        reward: done.reward,
        prizePaidMinor,
      };
    },

    leave: (nowMinute, at, airborne) => {
      const done = leaveActivity(get().session, nowMinute, airborne);
      if (!done.ok) return { ok: false, line: ACTIVITY_COPY.refusal[done.reason] };
      let refundedMinor = 0;
      if (done.refundMinor > 0) {
        const moved = credit(
          playerWallet(),
          done.refundMinor,
          'refund',
          ACTIVITY_COPY.refunded,
          at,
        );
        if (!moved.ok) return { ok: false, line: moved.reason };
        useProfile.getState().addCoins(done.refundMinor);
        refundedMinor = done.refundMinor;
      }
      if (done.way !== 'free' || get().session !== null)
        keep({ ...saved(), session: done.session });
      const line =
        done.way === 'left-early'
          ? ACTIVITY_COPY.leftEarly
          : refundedMinor > 0
            ? ACTIVITY_COPY.refunded
            : '';
      return { ok: true, line, refundedMinor };
    },

    tick: (nowMinute) => {
      const session = get().session;
      if (session === null) return;
      const moved = rebaseSession(session, nowMinute);
      if (moved !== null) keep({ ...saved(), session: moved });
    },

    reset: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* Storage refused. The record below is still cleared. */
      }
      set({ session: FRESH.session, skills: FRESH.skills, rng: FRESH.rng });
    },
  };
});
