/**
 * The comedy desk: one flat's director, memory and clip log, decided here
 * (`docs/design/COMEDY.md` §3, `docs/design/COMEDY-BEATS.md`).
 *
 * The room ticks it with its own calendar and the players really in the
 * flat. A player answers with a run id and an answer, never a result: the
 * desk checks the run is live, that this player is its chooser and that the
 * bit offers the answer. A roommate answers in character at once; a player
 * who lets the clock run out is answered in character too.
 *
 * Money moves only through the real purse (`settleComedyBuys`), at the
 * catalogue's price; a purchase the purse refuses moves nothing and earns no
 * receipt. Pure: the room writes what these return.
 */

import { COMEDY_TUNING, type CharacterId, type FlatFact } from '@roomate/content';
import {
  callbacksFor,
  choiceInCharacter,
  createComedyDirector,
  createFlatMemory,
  flatScene,
  forgetOldBits,
  offers,
  resolveBit,
  sceneMinute,
  settleComedyBuys,
  tickComedy,
  type ClipLog,
  type ComedyDirector,
  type ComedyStage,
  type FlatMemory,
  type FlatSceneInput,
  type Holdings,
  type ResolvedRipple,
  type SimClock,
} from '@roomate/sim';
import type { ComedyChoiceIntent } from '@roomate/shared';

export interface ComedyDesk {
  readonly director: ComedyDirector;
  readonly memory: FlatMemory;
  /** The last day callbacks were staged, so each day's come once. */
  readonly calledBackDay: number;
  readonly clips: readonly ClipLog[];
}

export function openComedyDesk(seed: number): ComedyDesk {
  return {
    director: createComedyDirector(seed),
    memory: createFlatMemory(),
    calledBackDay: -1,
    clips: [],
  };
}

export interface DeskScene {
  readonly clock: SimClock;
  readonly players: readonly { readonly id: string; readonly character: CharacterId }[];
  readonly facts: readonly FlatFact[];
  readonly cleanliness: number;
  /** Rent due, the landlord at the door: the room says so, the desk does not guess. */
  readonly critical: boolean;
  /** Flatmates' needs, where the room holds them. Unheld, they are as they woke. */
  readonly mateNeeds?: FlatSceneInput['mateNeeds'];
}

/** An answered bit: the outcome for the clients, and the ripple for the room to apply. */
export interface Answered {
  readonly stage: ComedyStage;
  readonly ripple: ResolvedRipple;
}

export interface DeskTurn {
  readonly desk: ComedyDesk;
  /** Stages to broadcast, in order. */
  readonly stages: readonly ComedyStage[];
  /** Bits answered on this turn, by a roommate or by the clock. */
  readonly answered: readonly Answered[];
}

function minuteOf(clock: SimClock): { readonly day: number; readonly minute: number } {
  return { day: clock.day, minute: Math.floor(clock.minuteOfDay) };
}

function keepClip(clips: readonly ClipLog[], clip: ClipLog): readonly ClipLog[] {
  return [...clips, clip].slice(-COMEDY_TUNING.clipsKept);
}

function answer(
  desk: ComedyDesk,
  choice: ComedyChoiceIntent['choice'],
  now: number,
): { readonly desk: ComedyDesk; readonly answered: Answered } | null {
  const run = desk.director.running;
  if (run === null || !offers(run, choice)) return null;
  const done = resolveBit(desk.director, run, choice, desk.memory, now);
  return {
    desk: {
      ...desk,
      director: done.director,
      memory: done.memory,
      clips: keepClip(desk.clips, done.clip),
    },
    answered: { stage: done.stage, ripple: done.ripple },
  };
}

function inCharacter(desk: ComedyDesk, now: number): ReturnType<typeof answer> {
  const run = desk.director.running;
  if (run === null) return null;
  const picked = choiceInCharacter(run);
  const withRng: ComedyDesk = {
    ...desk,
    director: { ...desk.director, running: { ...run, rng: picked.rng } },
  };
  return answer(withRng, picked.choice, now);
}

/** The desk's look at the flat, once per room tick. */
export function tickComedyDesk(desk: ComedyDesk, input: DeskScene): DeskTurn {
  const { day, minute } = minuteOf(input.clock);
  const now = sceneMinute({ day, minute });
  let next = desk;
  const stages: ComedyStage[] = [];
  const answered: Answered[] = [];

  if (day !== next.calledBackDay) {
    const memory = forgetOldBits(next.memory, day);
    stages.push(...callbacksFor(memory, day));
    next = { ...next, memory, calledBackDay: day };
  }

  const waiting = next.director.running;
  if (waiting !== null) {
    if (now - waiting.startedAt >= COMEDY_TUNING.choiceTimeoutMinutes) {
      const done = inCharacter(next, now);
      if (done !== null) {
        next = done.desk;
        stages.push(done.answered.stage);
        answered.push(done.answered);
      }
    }
    return { desk: next, stages, answered };
  }

  if (input.players.length === 0) return { desk: next, stages, answered };
  const scene = flatScene({
    day,
    minute,
    players: input.players,
    facts: input.facts,
    cleanliness: input.cleanliness,
    critical: input.critical,
    ...(input.mateNeeds === undefined ? {} : { mateNeeds: input.mateNeeds }),
  });
  const tick = tickComedy(next.director, scene, next.memory);
  next = { ...next, director: tick.director };
  if (tick.started === null) return { desk: next, stages, answered };
  stages.push(tick.started.setup);
  if (!tick.started.chooserIsPlayer) {
    const done = inCharacter(next, now);
    if (done !== null) {
      next = done.desk;
      stages.push(done.answered.stage);
      answered.push(done.answered);
    }
  }
  return { desk: next, stages, answered };
}

export type ChoiceRefusal = 'no-bit' | 'stale' | 'not-yours' | 'not-offered';

/** A player's answer, checked. Nothing changes unless every check passes. */
export function answerComedy(
  desk: ComedyDesk,
  sessionId: string,
  intent: ComedyChoiceIntent,
  clock: SimClock,
):
  | { readonly ok: true; readonly desk: ComedyDesk; readonly answered: Answered }
  | { readonly ok: false; readonly reason: ChoiceRefusal } {
  const run = desk.director.running;
  if (run === null) return { ok: false, reason: 'no-bit' };
  if (run.runId !== intent.runId) return { ok: false, reason: 'stale' };
  if (run.chooserId !== sessionId) return { ok: false, reason: 'not-yours' };
  const done = answer(desk, intent.choice, sceneMinute(minuteOf(clock)));
  if (done === null) return { ok: false, reason: 'not-offered' };
  return { ok: true, desk: done.desk, answered: done.answered };
}

/**
 * The bit's purchases, through each player's real purse, and a receipt chip
 * on the outcome for each one the purse accepted. A roommate has no purse
 * here: their purchase is not made.
 */
export function settleAnswered(
  answered: Answered,
  holdings: Readonly<Record<string, Holdings>>,
  clock: SimClock,
): { readonly stage: ComedyStage; readonly holdings: Readonly<Record<string, Holdings>> } {
  const settled = settleComedyBuys(holdings, answered.ripple, minuteOfClock(clock));
  if (settled.receipts.length === 0) return { stage: answered.stage, holdings };
  const end = answered.stage.directions.reduce((at, d) => Math.max(at, d.atMs + d.ms), 0);
  return {
    holdings: settled.holdings,
    stage: {
      ...answered.stage,
      directions: [
        ...answered.stage.directions,
        ...settled.receipts.map(({ who, chip }) => ({
          atMs: end,
          ms: 0,
          beat: 'chip' as const,
          who,
          chip,
        })),
      ],
    },
  };
}

function minuteOfClock(clock: SimClock): SimClock {
  return { day: clock.day, minuteOfDay: Math.floor(clock.minuteOfDay) };
}
