/**
 * Work, as the shell holds it.
 *
 * Every rule about a shift lives in `packages/sim/src/work`: whether it is
 * open, whether you may take it, what a run of answers scored and what the
 * whole thing is worth. This store owns none of them. It holds the state
 * those functions take and give back, writes it to localStorage, and calls
 * into the simulation for every movement.
 *
 * Two rules it keeps that are worth saying out loud:
 *
 * - **Nothing here works out a wage.** `payForShift` does, from the job's
 *   own data. The store hands over how late the raccoon was and how the
 *   beats went, and is told what it came to. A rate never travels on
 *   anything a player could edit.
 * - **One side pays.** Every wage goes through `earnCoin` under the run's
 *   own id. Where the server settles work it names the wage, from its own
 *   count, and the slip shows that wage; everywhere else this device pays
 *   what the simulation worked out. Experience is given here either way.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import { z } from 'zod';
import {
  WORK,
  oddJobById,
  rosterById,
  shiftById,
  tw,
  type BeatDef,
  type BeatGrade,
  type OddJobDef,
  type RosterDef,
  type ShiftDef,
} from '@roomate/content';
import {
  advanceMinutes,
  beatsForShift,
  canTakeOddJob,
  canTakeShift,
  clockPhase,
  closeRosterDay,
  levelFor,
  minutesLate,
  payForOddJob,
  payForShift,
  settledSlip,
  rosterCovers,
  practiceXp,
  signOff,
  signOn,
  standingAt,
  type PaySlip,
  type Standing,
  type RosterState,
  type WorkOffer,
  type WorkRefusalId,
  type WorkStanding,
} from '@roomate/sim';
import { useProfile } from '../../state/profile.ts';
import { useJar } from '../../state/jar.ts';
import { lifeMark } from '../../state/thisLife.ts';
import { newIntentId } from '../../state/intent.ts';
import {
  askWorkLeft,
  earnCoin,
  resendEarnings,
  workLeftUnasked,
  type Earned,
  type PaidWorkLeft,
} from '../../state/earn.ts';
import { useGameStore } from '../../game/store.ts';
import {
  notePractice,
  practiceLeft,
  practisedIn,
  rosterTeaches,
  type JobKind,
  type Practised,
  type PractiseDay,
} from './practised.ts';
import { usePlace } from '../../world/place/placeStore.ts';

const STORAGE_KEY = 'roomate.work.v1';

const rosterSchema = z
  .object({
    rosterId: z.string().min(1),
    signedDay: z.number().int().nonnegative(),
    misses: z.number().int().nonnegative(),
    lastPaidDay: z.number().int(),
  })
  .nullable();

/**
 * Every field carries its own fallback, the rule the profile and the Jar
 * both keep: one unreadable number must cost that number alone, never the
 * standing job a player has held for a week.
 */
const persistedSchema = z.object({
  roster: rosterSchema.catch(null),
  /** The day `doneToday` and the two counts belong to. */
  day: z.number().int().nonnegative().catch(0),
  doneToday: z.array(z.string()).catch([]),
  shiftsToday: z.number().int().nonnegative().catch(0),
  oddToday: z.number().int().nonnegative().catch(0),
  /** Days the Roster's own shift was worked, newest last. */
  rosterWorked: z.array(z.number().int().nonnegative()).catch([]),
  shiftsWorked: z.number().int().nonnegative().catch(0),
  /**
   * Shifts worked at each site, by place id: what standing is counted from.
   * A save written before standing existed has none, and reads as a first
   * day everywhere rather than as a crash.
   */
  siteShifts: z.record(z.string(), z.number().int().nonnegative()).catch({}),
  oddWorked: z.number().int().nonnegative().catch(0),
  /** The best a shift has gone, by shift id, as a whole percentage. Paid or not. */
  best: z.record(z.string(), z.number().int().min(0).max(100)).catch({}),
  timesLate: z.number().int().nonnegative().catch(0),
  timesWalkedOut: z.number().int().nonnegative().catch(0),
  earnedMinor: z.number().int().nonnegative().catch(0),
});

export type PersistedWork = z.infer<typeof persistedSchema>;

const DEFAULTS: PersistedWork = {
  roster: null,
  day: 0,
  doneToday: [],
  shiftsToday: 0,
  oddToday: 0,
  rosterWorked: [],
  shiftsWorked: 0,
  siteShifts: {},
  oddWorked: 0,
  best: {},
  timesLate: 0,
  timesWalkedOut: 0,
  earnedMinor: 0,
};

/** Read one stored week of work. Exported so the save rules are testable. */
export function parseWork(stored: unknown): PersistedWork {
  const result = persistedSchema.safeParse(stored);
  return result.success ? result.data : DEFAULTS;
}

/**
 * Shifts worked at one site. Zero where nobody there knows you yet.
 *
 * The count is the whole of what standing is made of, and it lives here
 * rather than in the simulation because it is a save, not a rule:
 * `standingAt` turns it into a rung and a share of the pay.
 */
export function siteCount(work: Pick<PersistedWork, 'siteShifts'>, placeId: string): number {
  return work.siteShifts[placeId] ?? 0;
}

/** Where the player stands at one site right now, for a screen to read. */
export function standingHere(placeId: string): Standing {
  return standingAt(siteCount(useWork.getState(), placeId));
}

function read(): PersistedWork {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return DEFAULTS;
    return parseWork(JSON.parse(raw) as unknown);
  } catch {
    return DEFAULTS;
  }
}

function write(work: PersistedWork): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(work));
  } catch {
    // A blocked store costs the player their work history, not their shift.
  }
}

/** How many Roster days are remembered. A lease week needs no more. */
const ROSTER_DAYS_KEPT = 14;

/** A shift in flight: the beats, the answers so far, how late it started. */
export interface ShiftRun {
  /** Made as the shift starts: one run is paid once. */
  readonly runId: string;
  readonly shiftId: string;
  /** What it earns, said before it started. */
  readonly pay: WorkPay;
  readonly beats: readonly BeatDef[];
  /** Which beat is on screen. */
  readonly at: number;
  readonly grades: readonly BeatGrade[];
  /** The reply to the last answer, shown before the next beat. */
  readonly reply: string | null;
  readonly minutesLate: number;
  readonly rostered: boolean;
}

/** What a finished job left on screen: the slip, and what it was for. */
export interface WorkDone {
  readonly slip: PaySlip;
  readonly name: string;
  readonly placeName: string;
  readonly levelledUp: boolean;
  /** Where the wage has got to. Nothing is called paid until it is. */
  readonly pay: Earned['state'] | Exclude<WorkPay, 'paid'>;
  /** How the shift went beside the best before it. Null for an odd job, which has no score. */
  readonly score: { readonly bestPct: number; readonly isNew: boolean } | null;
}

/**
 * What a job started now would earn: the wage and all its experience, half
 * the experience and no wage, or neither, for the score.
 */
export type WorkPay = 'paid' | 'practice' | 'score-only';

/** What is left of today, before anything is started. */
export interface WorkLeft {
  /** Null while whoever pays has not said. */
  readonly paid: Practised | null;
  /** Practice that still teaches something. */
  readonly practice: Practised;
}

export type WorkResult =
  { readonly ok: true } | { readonly ok: false; readonly refusal: WorkRefusalId };

export interface WorkStore extends PersistedWork {
  readonly run: ShiftRun | null;
  readonly done: WorkDone | null;
  /** What is left of the day's paid work, as whoever pays has said it. */
  readonly payLeft: PaidWorkLeft;
  /** When the purse's day ends, by this device's clock. Null when it is not known. */
  readonly purseDayEndsAt: number | null;
  /** Practice that has taught something today, as last counted. */
  readonly practised: Practised;
  /** What the Roster said when it last paid, docked or ended. */
  readonly rosterNote: string | null;
  /** Asks again what is left. On opening a screen that offers work, and after each wage. */
  readonly askPayLeft: () => Promise<void>;
  readonly startShift: (shiftId: string) => WorkResult;
  readonly answer: (optionId: string) => void;
  readonly carryOn: () => void;
  readonly finishShift: () => void;
  readonly walkOut: () => void;
  readonly takeOddJob: (jobId: string) => WorkResult;
  readonly clearDone: () => void;
  readonly signOnTo: (rosterId: string) => WorkResult;
  readonly handKeysBack: () => void;
  readonly clearRosterNote: () => void;
  /** Rolls the day over and settles any Roster days that have finished. */
  readonly settleDay: (today: number) => void;
  readonly reset: () => void;
}

/** What is left of today, from what the store last heard and counted. */
export function workLeft(
  work: Pick<WorkStore, 'payLeft' | 'practised' | 'day' | 'shiftsToday' | 'oddToday'>,
  today: number,
): WorkLeft {
  const practice = practiceLeft(work.practised);
  const { payLeft } = work;
  if (payLeft !== 'device') return { paid: payLeft, practice };
  const worked = work.day === today ? work : { shiftsToday: 0, oddToday: 0 };
  return {
    paid: {
      shifts: Math.max(0, WORK.shiftsPerDay - worked.shiftsToday),
      oddJobs: Math.max(0, WORK.oddJobsPerDay - worked.oddToday),
    },
    practice,
  };
}

/**
 * What a shift or an odd job started now would earn.
 *
 * To be asked, and shown, before anything starts: nobody is let into work
 * that will not pay, or will teach him nothing, without being told. Not
 * knowing is not a yes, so an unanswered question about pay is practice.
 */
export function payFor(kind: JobKind, left: WorkLeft): WorkPay {
  const some = (count: Practised): boolean => (kind === 'shift' ? count.shifts : count.oddJobs) > 0;
  if (left.paid !== null && some(left.paid)) return 'paid';
  return some(left.practice) ? 'practice' : 'score-only';
}

/** `payFor`, kept in step with the day and with what the server last said. */
export function useWorkPay(kind: JobKind): WorkPay {
  const today = useGameStore((s) => s.clock.day);
  return useWork((s) => payFor(kind, workLeft(s, today)));
}

/** `workLeft`, for a screen that shows the counts. */
export function useWorkLeft(): WorkLeft {
  const today = useGameStore((s) => s.clock.day);
  return workLeft(useWork(), today);
}

/**
 * The simulation's answer, where a full day is no longer a no: it is the end
 * of paid work, and what comes after is practice.
 */
export function mayStart(offer: WorkOffer): WorkOffer {
  return !offer.ok && offer.refusal === 'day-full' ? { ok: true } : offer;
}

/** The sim clock, as the rest of the shell holds it. */
function clockNow(): { day: number; minuteOfDay: number } {
  const clock = useGameStore.getState().clock;
  return { day: clock.day, minuteOfDay: clock.minuteOfDay };
}

/** Where the raccoon is standing, in the world's own addresses. */
function placeNow(): string {
  return usePlace.getState().place;
}

/**
 * Everything a work rule needs to know about the player, gathered once.
 *
 * Read fresh on every call rather than held: the clock moves, the player
 * walks, and a decision made against a stale copy of either is a decision
 * the player did not make.
 */
export function workStanding(): WorkStanding {
  const profile = useProfile.getState();
  const work = useWork.getState();
  return {
    clock: clockNow(),
    place: placeNow(),
    papers: useJar.getState().papers,
    level: levelFor(profile.xp),
    doneToday: work.doneToday,
    shiftsToday: work.shiftsToday,
    oddToday: work.oddToday,
  };
}

/** The Roster the player is signed on to, and its definition. */
export function signedRoster(roster: RosterState | null): RosterDef | undefined {
  return roster === null ? undefined : rosterById(roster.rosterId);
}

export const useWork = create<WorkStore>((set, get) => {
  const stored = read();

  const keep = (): void => {
    const store = get();
    write({
      roster: store.roster,
      day: store.day,
      doneToday: store.doneToday,
      shiftsToday: store.shiftsToday,
      oddToday: store.oddToday,
      rosterWorked: store.rosterWorked,
      shiftsWorked: store.shiftsWorked,
      siteShifts: store.siteShifts,
      oddWorked: store.oddWorked,
      best: store.best,
      timesLate: store.timesLate,
      timesWalkedOut: store.timesWalkedOut,
      earnedMinor: store.earnedMinor,
    });
  };

  /**
   * Be paid for one run of work, once, by whichever side pays.
   *
   * `deviceMinor` is a figure a simulation function worked out
   * (`payForShift`, `payForOddJob` or `closeRosterDay`) and is what is paid
   * only when this device is the one that pays. Nothing in this file
   * multiplies a rate by anything. The counters move by what was really
   * paid, when it was.
   */
  const bank = (
    run: { readonly runId: string; readonly type: string; readonly id: string },
    deviceMinor: number,
    note: string,
    told: (result: Earned) => void = () => undefined,
  ): void => {
    earnCoin({ ...run, deviceMinor, note }, clockNow(), (result) => {
      if (result.state === 'paid') {
        useProfile.getState().addCounters({ coinsEarned: result.amountMinor });
        set({ earnedMinor: get().earnedMinor + result.amountMinor });
        keep();
      }
      told(result);
      if (get().payLeft !== 'device') void get().askPayLeft();
    });
  };

  /** The slip of a run, brought up to what became of its wage. Another slip is left alone. */
  const settleSlip = (done: WorkDone, slip: (paidMinor: number) => PaySlip) => {
    set({ done });
    return (result: Earned): void => {
      const shown = get().done;
      if (shown !== done) return;
      set({
        done: {
          ...done,
          pay: result.state,
          ...(result.state === 'paid' && result.by === 'server'
            ? { slip: slip(result.amountMinor) }
            : {}),
        },
      });
    };
  };

  /** Spend the sim minutes the work took, the way a journey spends them. */
  const spendMinutes = (minutes: number): void => {
    const before = useGameStore.getState().clock;
    const after = advanceMinutes({ day: before.day, minuteOfDay: before.minuteOfDay }, minutes);
    useGameStore.getState().patch({ clock: after, phase: clockPhase(after) });
  };

  /** The day practice is counted by: the flat's where this device pays, the purse's otherwise. */
  const practiseDay = (): PractiseDay =>
    get().payLeft === 'device' ? { flatDay: clockNow().day } : { endsAt: get().purseDayEndsAt };

  /** Count practice again: another tab, or a new day, may have moved it. */
  const recount = (): void => {
    set({ practised: practisedIn(practiseDay(), Date.now()) });
  };

  /** What one more job of this kind earns, counted afresh. */
  const payNow = (kind: JobKind): WorkPay => {
    recount();
    return payFor(kind, workLeft(get(), clockNow().day));
  };

  /**
   * What a run teaches, given and counted. Practice used up in another tab
   * since it started teaches nothing, and the slip says so.
   */
  const teach = (kind: JobKind, promised: WorkPay, xp: number) => {
    recount();
    const left = practiceLeft(get().practised);
    const teaches = (kind === 'shift' ? left.shifts : left.oddJobs) > 0;
    const pay = promised === 'practice' && !teaches ? 'score-only' : promised;
    const taught = pay === 'paid' ? xp : pay === 'practice' ? practiceXp(xp) : 0;
    if (pay === 'practice') {
      notePractice(kind, practiseDay(), Date.now());
      recount();
    }
    return { pay, xp: taught, levelledUp: taught > 0 && useProfile.getState().addXp(taught) };
  };

  /**
   * What a day on the Roster teaches. Where this device pays, every day of
   * the flat's is one. Where a server does, it is one in a day of the
   * purse's, as its pay is: days run through on the flat's clock teach no more.
   */
  const rosterTaught = (xp: number): void => {
    if (get().payLeft !== 'device') {
      if (!rosterTeaches(practiseDay(), Date.now())) return;
      notePractice('roster', practiseDay(), Date.now());
    }
    useProfile.getState().addXp(xp);
  };

  /**
   * One paid job fewer, at once: the server says the same when it answers,
   * and until then a second start must not be promised the same wage.
   */
  const spendPaid = (kind: JobKind): void => {
    const left = get().payLeft;
    if (left === null || left === 'device') return;
    const key = kind === 'shift' ? 'shifts' : 'oddJobs';
    set({ payLeft: { ...left, [key]: Math.max(0, left[key] - 1) } });
  };

  /**
   * Mark one job finished today, so a day cannot be worked twice over.
   *
   * A shift also counts against the place it was worked at, because standing
   * is per employer: five shifts spread over five sites is a first day at all
   * five, and `standingAt` in the simulation reads that count alone. An odd
   * job counts against nobody — there is no one there who knows you. Practice
   * is not work: it is done for the day and counts for nothing else.
   */
  const markDone = (id: string, kind: 'shift' | 'odd' | 'practice', placeId?: string): void => {
    const store = get();
    const here = placeId === undefined ? {} : { [placeId]: siteCount(store, placeId) + 1 };
    set({
      day: clockNow().day,
      doneToday: [...store.doneToday, id],
      shiftsToday: store.shiftsToday + (kind === 'shift' ? 1 : 0),
      oddToday: store.oddToday + (kind === 'odd' ? 1 : 0),
      shiftsWorked: store.shiftsWorked + (kind === 'shift' ? 1 : 0),
      siteShifts: { ...store.siteShifts, ...here },
      oddWorked: store.oddWorked + (kind === 'odd' ? 1 : 0),
    });
  };

  return {
    ...stored,
    run: null,
    done: null,
    payLeft: workLeftUnasked(),
    purseDayEndsAt: null,
    practised: { shifts: 0, oddJobs: 0 },
    rosterNote: null,

    askPayLeft: async () => {
      const payLeft = await askWorkLeft();
      const said = payLeft !== null && payLeft !== 'device';
      set({ payLeft, ...(said ? { purseDayEndsAt: Date.now() + payLeft.nextDayInMs } : {}) });
      recount();
    },

    startShift: (shiftId) => {
      const shift: ShiftDef | undefined = shiftById(shiftId);
      if (shift === undefined) return { ok: false, refusal: 'not-here' };
      const standing = workStanding();
      const offer = mayStart(canTakeShift(shift, standing));
      if (!offer.ok) return offer;
      const roster = get().roster;
      set({
        done: null,
        run: {
          runId: newIntentId(),
          shiftId,
          pay: payNow('shift'),
          beats: beatsForShift(shift, standing.clock.day),
          at: 0,
          grades: [],
          reply: null,
          minutesLate: minutesLate(shift, standing.clock),
          rostered: rosterCovers(roster, signedRoster(roster), shiftId),
        },
      });
      return { ok: true };
    },

    answer: (optionId) => {
      const run = get().run;
      if (run === null || run.reply !== null) return;
      const beat = run.beats[run.at];
      if (beat === undefined) return;
      const option = beat.options.find((candidate) => candidate.id === optionId);
      if (option === undefined) return;
      set({
        run: { ...run, grades: [...run.grades, option.grade], reply: option.reply },
      });
    },

    carryOn: () => {
      const run = get().run;
      if (run === null || run.reply === null) return;
      set({ run: { ...run, at: run.at + 1, reply: null } });
    },

    finishShift: () => {
      const run = get().run;
      if (run === null) return;
      const shift = shiftById(run.shiftId);
      if (shift === undefined) {
        set({ run: null });
        return;
      }
      const worked = payForShift(shift, {
        minutesLate: run.minutesLate,
        grades: run.grades,
        rostered: run.rostered,
        /* The shifts worked here before this one: standing is what you had
           walking in, not a rise granted by the shift that is being paid. */
        shiftsHere: siteCount(get(), shift.placeId),
      });
      // Counted before the minutes pass, or a run over midnight is tomorrow's.
      const { pay, xp, levelledUp } = teach('shift', run.pay, worked.xp);
      const slip = { ...worked, xp };
      spendMinutes(shift.minutes);
      const wentPct = Math.round(slip.quality.fraction * 100);
      const before = get().best[shift.id];
      const score = {
        bestPct: Math.max(wentPct, before ?? 0),
        isNew: before === undefined || wentPct > before,
      };
      set({ best: { ...get().best, [shift.id]: score.bestPct } });
      const { name, placeName } = shift;
      if (pay !== 'paid') {
        markDone(shift.id, 'practice');
        set({ run: null, done: { slip, name, placeName, levelledUp, pay, score } });
        keep();
        return;
      }
      spendPaid('shift');
      markDone(shift.id, 'shift', shift.placeId);
      const roster = get().roster;
      const rosterWorked =
        roster !== null && rosterCovers(roster, signedRoster(roster), shift.id)
          ? [...get().rosterWorked, clockNow().day].slice(-ROSTER_DAYS_KEPT)
          : get().rosterWorked;
      set({
        run: null,
        rosterWorked,
        timesLate: get().timesLate + (slip.late ? 1 : 0),
      });
      keep();
      bank(
        { runId: run.runId, type: 'shift', id: shift.id },
        slip.payMinor,
        tw('work.paid.note', { job: shift.name, place: shift.placeName }),
        settleSlip({ slip, name, placeName, levelledUp, pay: 'waiting', score }, (paidMinor) =>
          settledSlip(shift, paidMinor, slip.xp, slip.standing),
        ),
      );
    },

    walkOut: () => {
      if (get().run === null) return;
      // No pay, and it is said out loud rather than quietly forgotten.
      set({ run: null, timesWalkedOut: get().timesWalkedOut + 1, rosterNote: tw('work.left') });
      keep();
    },

    takeOddJob: (jobId) => {
      const job: OddJobDef | undefined = oddJobById(jobId);
      if (job === undefined) return { ok: false, refusal: 'not-here' };
      const offer = mayStart(canTakeOddJob(job, workStanding()));
      if (!offer.ok) return offer;
      const worked = payForOddJob(job);
      const { pay, xp, levelledUp } = teach('odd', payNow('odd'), worked.xp);
      const slip = { ...worked, xp };
      spendMinutes(job.minutes);
      const { name, placeName } = job;
      if (pay !== 'paid') {
        markDone(job.id, 'practice');
        set({ done: { slip, name, placeName, levelledUp, pay, score: null } });
        keep();
        return { ok: true };
      }
      spendPaid('odd');
      markDone(job.id, 'odd');
      keep();
      bank(
        { runId: newIntentId(), type: 'odd-job', id: job.id },
        slip.payMinor,
        tw('work.paid.oddnote', { job: job.name }),
        settleSlip({ slip, name, placeName, levelledUp, pay: 'waiting', score: null }, () => slip),
      );
      return { ok: true };
    },

    clearDone: () => {
      set({ done: null });
    },

    signOnTo: (rosterId) => {
      const roster = rosterById(rosterId);
      if (roster === undefined) return { ok: false, refusal: 'not-here' };
      const signing = signOn(roster, {
        day: clockNow().day,
        place: placeNow(),
        papers: useJar.getState().papers,
        current: get().roster,
      });
      if (!signing.ok) {
        return {
          ok: false,
          refusal: signing.refusal === 'no-paper' ? 'no-paper' : 'not-here',
        };
      }
      set({
        roster: signing.state,
        rosterWorked: [],
        rosterNote: tw('work.roster.signed', { place: roster.placeName }),
      });
      keep();
      return { ok: true };
    },

    handKeysBack: () => {
      set({ roster: signOff(), rosterWorked: [] });
      keep();
    },

    clearRosterNote: () => {
      set({ rosterNote: null });
    },

    settleDay: (today) => {
      const store = get();
      let roster = store.roster;
      let note: string | null = null;

      /*
       * Every day that has finished since the Roster last paid. The loop is
       * bounded by the days remembered, so a save opened a month later
       * settles the fortnight it can account for and not a year of days it
       * cannot.
       */
      if (roster !== null) {
        const def = signedRoster(roster);
        if (def !== undefined) {
          const from = Math.max(roster.lastPaidDay + 1, today - ROSTER_DAYS_KEPT);
          for (let day = from; day < today && roster !== null; day += 1) {
            const worked = store.rosterWorked.includes(day);
            const closed = closeRosterDay(def, roster, day, worked);
            roster = closed.state;
            if (closed.day.payMinor > 0) {
              // Named by the life and the day it is for: one run however often that day is closed.
              const life = lifeMark();
              rosterTaught(closed.day.xp);
              bank(
                {
                  runId: `roster-${def.id}-${life === null ? '' : `${life}-`}${String(store.roster?.signedDay ?? 0)}-${String(day)}`,
                  type: 'roster',
                  id: def.id,
                },
                closed.day.payMinor,
                tw('work.trail.roster', { place: def.placeName }),
              );
            }
            if (closed.day.ended) note = tw('work.roster.ended');
            else if (closed.day.missed) note = tw('work.roster.docked');
            else note = tw('work.roster.paid');
          }
        }
      }

      const rolled = store.day === today;
      set({
        roster,
        ...(note === null ? {} : { rosterNote: note }),
        ...(rolled ? {} : { day: today, doneToday: [], shiftsToday: 0, oddToday: 0 }),
      });
      keep();
      recount();
    },

    reset: () => {
      set({ ...DEFAULTS, run: null, done: null, rosterNote: null });
      write(DEFAULTS);
    },
  };
});

/** The misses a Roster forgives, for the line that says how many are left. */
export const MISSES_ALLOWED = WORK.missesAllowed;

/**
 * Keep the day and the Roster in step while a work screen is open.
 *
 * An effect, not a render: settling a day pays coins, and money must never
 * move in the middle of drawing a screen.
 */
export function useWorkDay(): void {
  const day = useGameStore((s) => s.clock.day);
  const settleDay = useWork((s) => s.settleDay);
  const askPayLeft = useWork((s) => s.askPayLeft);
  const payLeft = useWork((s) => s.payLeft);
  useEffect(() => {
    settleDay(day);
    void resendEarnings().then(askPayLeft);
  }, [settleDay, askPayLeft, day]);
  /* The day that pays is the purse's: ask again as its next one starts. */
  const nextDayInMs = payLeft === null || payLeft === 'device' ? null : payLeft.nextDayInMs;
  useEffect(() => {
    if (nextDayInMs === null) return undefined;
    const timer = window.setTimeout(() => void askPayLeft(), nextDayInMs + 1000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [askPayLeft, nextDayInMs]);
}

/**
 * The development harness: stand at a site, at an hour.
 *
 * Time only runs in the flat and travel is another lane's screen, so without
 * this a work screen opened from the shell is at home at midnight and every
 * shift reads as shut — which makes the board impossible to look at, and the
 * behaviour impossible to test. `?work=<job id>` puts the raccoon at that
 * job's address and `?clock=<day>:<hour>:<minute>` sets the sim clock.
 *
 * Development builds only, the way the scene's own focus and zoom flags are
 * gated. It changes nothing a player can reach.
 */
export function useWorkHarness(): void {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const query = new URLSearchParams(window.location.search);

    const jobId = query.get('work');
    if (jobId !== null) {
      const place = shiftById(jobId)?.placeId ?? oddJobById(jobId)?.placeId;
      if (place !== undefined) usePlace.getState().placeAt(place, { x: 0, z: 0, facing: 0 });
    }

    const clock = query.get('clock');
    if (clock !== null) {
      const [day, hour, minute] = clock.split(':').map((part) => Number.parseInt(part, 10));
      if (
        day !== undefined &&
        hour !== undefined &&
        Number.isFinite(day) &&
        Number.isFinite(hour)
      ) {
        const next = {
          day,
          minuteOfDay: hour * 60 + (minute !== undefined && Number.isFinite(minute) ? minute : 0),
        };
        useGameStore.getState().patch({ clock: next, phase: clockPhase(next) });
      }
    }
  }, []);
}
