/**
 * The rules of a Spell: how one starts, runs over sim days, is helped, and
 * ends.
 *
 * This is the whole of the framework the six chapters sit on. Illness, a
 * night out, a row on the landing, a night in the Watchhouse, a stretch
 * away and a term at the Night Class are all the same four calls:
 * `beginSpell`, `advanceSpell`, `actOnSpell`, and the outcome one of those
 * hands back. A seventh kind is a data file in
 * `packages/content/src/life`, not a new subsystem.
 *
 * Two rules it keeps, and they are the load-bearing ones:
 *
 * - **A Spell advances on the sim clock.** `advanceSpell` takes a
 *   `{day, minuteOfDay}` and works out how many stage lengths have passed
 *   since the stage began. No timer, no wall clock, no `Date.now`: a tab
 *   left open overnight and a tab resumed from a save reach the same stage.
 * - **A price is resolved from the definition, never passed in.** An
 *   action's cost comes off `SpellActionDef.costMinor` and nothing else:
 *   the caller says "I did this" and is told what it cost. That is the
 *   shape the standing rule wants, and it is honest to say what it is not
 *   yet: the shell has no server, so today the caller is the browser and
 *   the whole economy is client-authoritative, exactly as the Jar, the
 *   shop and work already are. The seam is here for the day there is a
 *   server; it is not a protection today. Recorded in `docs/DECISIONS.md`.
 */

import {
  type NeedKey,
  type Spell,
  type SpellActionDef,
  type SpellDef,
  type SpellEndingDef,
  type SpellStageDef,
  type SpellWho,
} from '@roomate/content';
import { hoursBetween, type SimClock } from '../clock/clock.js';
import type { NeedModifiers } from '../needs/needs.js';

/** Why a Spell refused to start, or an action refused to happen. */
export type SpellRefusalId =
  /** Something else is already going on. One at a time. */
  | 'busy'
  /** The chapter is laid in but not drawn. No screen should have offered it. */
  | 'not-drawn'
  /** This Spell has already ended. */
  | 'finished'
  /** Not in this stage. */
  | 'wrong-stage'
  /** A `once` action that has already been used. */
  | 'already-done'
  /** A roommate tried to do the patient's own action, or the reverse. */
  | 'not-yours'
  /** The jar will not cover it. */
  | 'no-money'
  /** The definition and the state disagree. A bug, surfaced rather than hidden. */
  | 'unknown';

export type SpellResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: SpellRefusalId };

function refuse<T>(reason: SpellRefusalId): SpellResult<T> {
  return { ok: false, reason };
}

/** The stage a Spell is in, or undefined when the two disagree. */
export function stageOf(def: SpellDef, spell: Spell): SpellStageDef | undefined {
  return def.stages.find((stage) => stage.id === spell.stageId);
}

export function endingOf(def: SpellDef, id: string | null): SpellEndingDef | undefined {
  if (id === null) return undefined;
  return def.endings.find((ending) => ending.id === id);
}

/** True while the raccoon is not in the flat, which is what the others feel. */
export function isAway(def: SpellDef, spell: Spell): boolean {
  return stageOf(def, spell)?.awayFromFlat ?? false;
}

/**
 * Start a Spell.
 *
 * Refuses to start a second one while the first is still running: trouble
 * in ROOMATE queues, it does not stack. That is what stops a player being
 * ill at the Mend and out dancing on the same evening, and it is one rule
 * rather than a special case per chapter.
 */
export function beginSpell(
  def: SpellDef,
  who: SpellWho,
  at: SimClock,
  running: Spell | null = null,
): SpellResult<Spell> {
  if (!def.drawn) return refuse('not-drawn');
  if (running !== null && running.ending === null) return refuse('busy');
  const opening = def.stages.find((stage) => stage.id === def.onset.stageId);
  if (opening === undefined) return refuse('unknown');
  return {
    ok: true,
    value: {
      defId: def.id,
      who,
      startedDay: at.day,
      stageId: opening.id,
      stageStarted: { day: at.day, minuteOfDay: at.minuteOfDay },
      care: 0,
      spentMinor: 0,
      done: [],
      helpers: [],
      ending: null,
    },
  };
}

/** Where a stage hands on to, once its days are up. */
function nextIdFor(stage: SpellStageDef): (care: number) => string | undefined {
  return (care: number) => {
    if (stage.careNeeded !== undefined) {
      const enough = care >= stage.careNeeded;
      const target = enough ? stage.ifHelped : stage.ifIgnored;
      if (target !== undefined) return target;
    }
    return stage.then ?? stage.ending;
  };
}

/** Sim hours still to run in this stage. Negative once it is overdue. */
export function hoursLeft(def: SpellDef, spell: Spell, now: SimClock): number {
  const stage = stageOf(def, spell);
  if (stage === undefined || spell.ending !== null) return 0;
  const run = hoursBetween(spell.stageStarted, now);
  return stage.days * 24 - run;
}

export interface SpellStep {
  readonly spell: Spell;
  /** True when at least one stage turned in this step. */
  readonly turned: boolean;
  /** The ending it reached, if it reached one in this step. */
  readonly ended: SpellEndingDef | null;
}

/**
 * Move a Spell on to where the clock says it should be.
 *
 * Called with whatever clock the caller holds, however long it has been: a
 * stage that should have turned three times while a tab was shut turns
 * three times here, because each turn advances `stageStarted` by that
 * stage's own length rather than snapping it to now. Care resets on every
 * turn, so looking after somebody on Monday does not pay for Tuesday.
 */
export function advanceSpell(def: SpellDef, spell: Spell, now: SimClock): SpellStep {
  if (spell.ending !== null) return { spell, turned: false, ended: null };

  let current = spell;
  let turned = false;
  let ended: SpellEndingDef | null = null;

  // A stage of zero days would never finish; the guard is the loop's bound.
  for (let guard = 0; guard < 64; guard += 1) {
    const stage = stageOf(def, current);
    if (stage === undefined || stage.days <= 0) break;
    const run = hoursBetween(current.stageStarted, now);
    if (run < stage.days * 24) break;

    const nextId = nextIdFor(stage)(current.care);
    const startedAt = advanceStageClock(current.stageStarted, stage.days);
    if (nextId === undefined) break;

    const ending = def.endings.find((one) => one.id === nextId);
    if (ending !== undefined) {
      current = { ...current, ending: ending.id, stageStarted: startedAt, care: 0 };
      ended = ending;
      turned = true;
      break;
    }

    const next = def.stages.find((one) => one.id === nextId);
    if (next === undefined) break;
    current = { ...current, stageId: next.id, stageStarted: startedAt, care: 0 };
    turned = true;
  }

  return { spell: current, turned, ended };
}

/** The clock a stage's successor starts on: its predecessor plus its length. */
function advanceStageClock(from: SimClock, days: number): SimClock {
  const minutes = from.minuteOfDay + days * 24 * 60;
  const whole = Math.floor(minutes / 1440);
  return { day: from.day + whole, minuteOfDay: minutes - whole * 1440 };
}

/** Everything an action gave back, once it was allowed. */
export interface SpellAct {
  readonly spell: Spell;
  readonly action: SpellActionDef;
  /** What it cost, in minor units, straight off the definition. */
  readonly spentMinor: number;
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  /** Bond points, and who earned them. Zero when it was the patient's own. */
  readonly bond: { readonly who: SpellWho; readonly points: number } | null;
  /** The ending it jumped straight to, if it did. */
  readonly ended: SpellEndingDef | null;
}

export interface ActContext {
  /** What is in the acting raccoon's jar, in minor units. */
  readonly purseMinor: number;
  readonly now: SimClock;
}

/** The actions offered right now, to this raccoon. */
export function actionsFor(def: SpellDef, spell: Spell, by: SpellWho): readonly SpellActionDef[] {
  if (spell.ending !== null) return [];
  const mine = by === spell.who ? 'self' : 'other';
  return def.actions.filter((action) => {
    if (action.by !== mine) return false;
    if (action.stages.length > 0 && !action.stages.includes(spell.stageId)) return false;
    if (action.once === true && spell.done.includes(action.id)) return false;
    return true;
  });
}

/**
 * Do something about a Spell.
 *
 * The cost is read off the definition, never passed in. The jar figure in
 * the context is only ever compared against it, so the worst a tampered
 * client can do is be told it cannot afford something it can.
 */
export function actOnSpell(
  def: SpellDef,
  spell: Spell,
  actionId: string,
  by: SpellWho,
  ctx: ActContext,
): SpellResult<SpellAct> {
  if (spell.ending !== null) return refuse('finished');
  const action = def.actions.find((one) => one.id === actionId);
  if (action === undefined) return refuse('unknown');

  const mine = by === spell.who ? 'self' : 'other';
  if (action.by !== mine) return refuse('not-yours');
  if (action.stages.length > 0 && !action.stages.includes(spell.stageId))
    return refuse('wrong-stage');
  if (action.once === true && spell.done.includes(action.id)) return refuse('already-done');

  const cost = action.costMinor ?? 0;
  if (cost > ctx.purseMinor) return refuse('no-money');

  const helpers =
    action.by === 'other' && !spell.helpers.includes(by) ? [...spell.helpers, by] : spell.helpers;

  let next: Spell = {
    ...spell,
    care: spell.care + (action.care ?? 0),
    spentMinor: spell.spentMinor + cost,
    done: [...spell.done, action.id],
    helpers,
  };

  let ended: SpellEndingDef | null = null;
  if (action.jump !== undefined) {
    const ending = def.endings.find((one) => one.id === action.jump);
    if (ending !== undefined) {
      next = { ...next, ending: ending.id, care: 0 };
      ended = ending;
    } else {
      const stage = def.stages.find((one) => one.id === action.jump);
      if (stage === undefined) return refuse('unknown');
      next = {
        ...next,
        stageId: stage.id,
        stageStarted: { day: ctx.now.day, minuteOfDay: ctx.now.minuteOfDay },
        care: 0,
      };
    }
  }

  return {
    ok: true,
    value: {
      spell: next,
      action,
      spentMinor: cost,
      needDeltas: action.needDeltas ?? {},
      bond:
        action.bond !== undefined && action.by === 'other'
          ? { who: by, points: action.bond }
          : null,
      ended,
    },
  };
}

/** What an ending leaves behind, worked out once from the definition. */
export interface SpellOutcome {
  readonly endingId: string;
  readonly name: string;
  readonly line: string;
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  /** Negative is a bill. Integer minor units. */
  readonly moneyDeltaMinor: number;
  /** Bond points per roommate who helped, keyed by who they are. */
  readonly bondByWho: Readonly<Record<SpellWho, number>>;
  /** Bond off everybody, when nobody turned up at all. */
  readonly bondIfAlone: number;
}

export function outcomeOf(def: SpellDef, spell: Spell): SpellOutcome | null {
  const ending = endingOf(def, spell.ending);
  if (ending === undefined) return null;
  const bondByWho: Record<SpellWho, number> = {};
  if (ending.bondPerHelper !== undefined) {
    for (const helper of spell.helpers) bondByWho[helper] = ending.bondPerHelper;
  }
  return {
    endingId: ending.id,
    name: ending.name,
    line: ending.line,
    needDeltas: ending.needDeltas ?? {},
    moneyDeltaMinor: ending.moneyDelta ?? 0,
    bondByWho,
    bondIfAlone: spell.helpers.length === 0 ? (ending.bondIfAlone ?? 0) : 0,
  };
}

/**
 * How the current stage bends the needs, in the shape `stepNeeds` takes.
 *
 * This is the whole of a Spell's grip on the simulation between stages: no
 * other code path changes a need because somebody is ill or hungover.
 */
export function spellModifiers(def: SpellDef, spell: Spell): NeedModifiers {
  const stage = stageOf(def, spell);
  if (stage === undefined || spell.ending !== null) return {};
  return { rateScale: stage.needRate ?? {}, gainPerHour: stage.needGain ?? {} };
}
