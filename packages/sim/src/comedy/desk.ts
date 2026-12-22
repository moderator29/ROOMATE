/**
 * The comedy desk: one flat's director, memory and clip log
 * (`docs/design/COMEDY.md` §3, `docs/design/COMEDY-BEATS.md`).
 *
 * One desk for both games. The game server ticks it with the flat it holds
 * (`hold.ts`); the solo game ticks it with its own flat. Whoever calls it
 * builds the scene from real state; the desk only decides.
 *
 * A player answers with a run id and an answer, never a result: the desk
 * checks the run is live, that this actor is its chooser and that the bit
 * offers the answer. A roommate answers in character at once; a player who
 * lets the clock run out is answered in character too.
 *
 * Money moves only through the real purse (`settleAnswered`), at the
 * catalogue's price; a purchase the purse refuses moves nothing and earns no
 * receipt. Pure: the caller writes what these return.
 */

import {
  BREAKFAST_BITS,
  COMEDY_BITS,
  COMEDY_TUNING,
  type BitDef,
  type ChoiceKind,
} from '@roomate/content';
import type { WalletClock } from '../economy/wallet.js';
import type { Holdings } from '../items/purchase.js';
import { createFlatMemory, forgetOldBits, type FlatMemory } from '../ai/memory.js';
import { settleComedyBuys } from './apply.js';
import { callbacksFor } from './callbacks.js';
import { createComedyDirector, offers, tickComedy, type ComedyDirector } from './director.js';
import { choiceInCharacter, resolveBit } from './resolve.js';
import {
  sceneMinute,
  type ClipLog,
  type ComedyScene,
  type ComedyStage,
  type ResolvedRipple,
} from './scene.js';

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

/** An answered bit: the outcome for the clients, and the ripple for the caller to apply. */
export interface Answered {
  readonly stage: ComedyStage;
  readonly ripple: ResolvedRipple;
  /** Whether an excuse or a blame landed with the room; every other answer lands. */
  readonly landed: boolean;
}

export interface DeskTurn {
  readonly desk: ComedyDesk;
  /** Stages to play, in order. An answered one is also in `answered`. */
  readonly stages: readonly ComedyStage[];
  /** Bits answered on this turn, by a roommate or by the clock. */
  readonly answered: readonly Answered[];
}

function keepClip(clips: readonly ClipLog[], clip: ClipLog): readonly ClipLog[] {
  return [...clips, clip].slice(-COMEDY_TUNING.clipsKept);
}

function answer(
  desk: ComedyDesk,
  choice: ChoiceKind,
  now: number,
  bits: readonly BitDef[],
): { readonly desk: ComedyDesk; readonly answered: Answered } | null {
  const run = desk.director.running;
  if (run === null || !offers(run, choice, bits)) return null;
  const done = resolveBit(desk.director, run, choice, desk.memory, now, bits);
  return {
    desk: {
      ...desk,
      director: done.director,
      memory: done.memory,
      clips: keepClip(desk.clips, done.clip),
    },
    answered: { stage: done.stage, ripple: done.ripple, landed: done.landed },
  };
}

function inCharacter(
  desk: ComedyDesk,
  now: number,
  bits: readonly BitDef[],
): ReturnType<typeof answer> {
  const run = desk.director.running;
  if (run === null) return null;
  const picked = choiceInCharacter(run, bits);
  const withRng: ComedyDesk = {
    ...desk,
    director: { ...desk.director, running: { ...run, rng: picked.rng } },
  };
  return answer(withRng, picked.choice, now, bits);
}

/** The desk's look at the flat. Call it every tick with the flat as it really is. */
export function tickComedyDesk(
  desk: ComedyDesk,
  scene: ComedyScene,
  bits: readonly BitDef[] = COMEDY_BITS,
): DeskTurn {
  const now = sceneMinute(scene);
  let next = desk;
  const stages: ComedyStage[] = [];
  const answered: Answered[] = [];
  const play = (done: ReturnType<typeof answer>): void => {
    if (done === null) return;
    next = done.desk;
    stages.push(done.answered.stage);
    answered.push(done.answered);
  };

  /* A new day's callbacks wait for the morning, and for somebody up to hear them. */
  const upAndAbout =
    scene.minute >= COMEDY_TUNING.callbackHour * 60 &&
    scene.actors.some((actor) => actor.isPlayer && actor.awake && actor.home);
  if (scene.day !== next.calledBackDay && upAndAbout) {
    const memory = forgetOldBits(next.memory, scene.day);
    stages.push(...callbacksFor(memory, scene.day, [...bits, ...BREAKFAST_BITS]));
    next = { ...next, memory, calledBackDay: scene.day };
  }

  const waiting = next.director.running;
  if (waiting !== null) {
    if (now - waiting.startedAt >= COMEDY_TUNING.choiceTimeoutMinutes) {
      play(inCharacter(next, now, bits));
    }
    return { desk: next, stages, answered };
  }

  /* Nobody to play it to: no player here, or every one of them has their paws full. */
  if (!scene.actors.some((actor) => actor.isPlayer && actor.busy !== true)) {
    return { desk: next, stages, answered };
  }
  const tick = tickComedy(next.director, scene, next.memory, bits);
  next = { ...next, director: tick.director };
  if (tick.started === null) return { desk: next, stages, answered };
  stages.push(tick.started.setup);
  if (!tick.started.chooserIsPlayer) play(inCharacter(next, now, bits));
  return { desk: next, stages, answered };
}

export type ChoiceRefusal = 'no-bit' | 'stale' | 'not-yours' | 'not-offered';

/** A player's answer, checked. Nothing changes unless every check passes. */
export function answerComedy(
  desk: ComedyDesk,
  actorId: string,
  intent: { readonly runId: string; readonly choice: ChoiceKind },
  at: { readonly day: number; readonly minute: number },
  bits: readonly BitDef[] = COMEDY_BITS,
):
  | { readonly ok: true; readonly desk: ComedyDesk; readonly answered: Answered }
  | { readonly ok: false; readonly reason: ChoiceRefusal } {
  const run = desk.director.running;
  if (run === null) return { ok: false, reason: 'no-bit' };
  if (run.runId !== intent.runId) return { ok: false, reason: 'stale' };
  if (run.chooserId !== actorId) return { ok: false, reason: 'not-yours' };
  const done = answer(desk, intent.choice, sceneMinute(at), bits);
  if (done === null) return { ok: false, reason: 'not-offered' };
  return { ok: true, desk: done.desk, answered: done.answered };
}

export interface Settled {
  /** The outcome, with a receipt chip for each purchase the purse accepted. */
  readonly stage: ComedyStage;
  readonly holdings: Readonly<Record<string, Holdings>>;
  /** Catalogue ids actually bought, for fittings (`hold.ts`). */
  readonly bought: readonly string[];
}

/**
 * The bit's purchases, through each purse the caller holds. An actor with no
 * purse here (a roommate) makes no purchase.
 */
export function settleAnswered(
  answered: Answered,
  holdings: Readonly<Record<string, Holdings>>,
  at: WalletClock,
): Settled {
  const clock = { day: at.day, minuteOfDay: Math.floor(at.minuteOfDay) };
  const settled = settleComedyBuys(holdings, answered.ripple, clock);
  if (settled.receipts.length === 0) return { stage: answered.stage, holdings, bought: [] };
  const end = answered.stage.directions.reduce((last, d) => Math.max(last, d.atMs + d.ms), 0);
  return {
    holdings: settled.holdings,
    bought: settled.receipts.flatMap(({ chip }) =>
      chip.kind === 'receipt' ? [chip.buyableId] : [],
    ),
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
