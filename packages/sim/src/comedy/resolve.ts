/**
 * The answer, and what it does (`docs/design/COMEDY.md` §3.2 to §3.4).
 *
 * An excuse or a blame is rolled against the room: the listener's ear, less
 * every time this culprit has tried it lately. Then the room reacts, each in
 * character, picked from who is really there. Then the ripple: needs, bonds,
 * grudges, the landlord's patience, real purchases and real cooking for the
 * caller to put through the real purse and larder, and the flat's memory.
 */

import {
  CHOICE_LEANING,
  CHOICE_LEANING_FLOOR,
  COMEDY_BITS,
  COMEDY_TUNING,
  DEFAULT_REACTION,
  EXCUSE_EAR,
  REACTIONS,
  type ActorRef,
  type BitDef,
  type CharacterId,
  type ChoiceKind,
  type ReactionDef,
  type RippleChip,
  type RippleDef,
  type StageDirection,
} from '@roomate/content';
import { chance, pickWeighted, type RngState } from '../core/rng.js';
import { rememberBit, type FlatMemory } from '../ai/memory.js';
import { layBeats, type Cue } from './stage.js';
import type { ComedyDirector } from './director.js';
import type { BitRun, ClipLog, ComedyStage, ResolvedRipple } from './scene.js';

function bitOf(run: BitRun, bits: readonly BitDef[]): BitDef {
  const def = bits.find((b) => b.id === run.bitId);
  if (def === undefined) throw new Error(`No bit called ${run.bitId}`);
  return def;
}

/** What the engine answers for a roommate, or a player who let the clock run out. */
export function choiceInCharacter(
  run: BitRun,
  bits: readonly BitDef[] = COMEDY_BITS,
): { readonly choice: ChoiceKind; readonly rng: RngState } {
  const def = bitOf(run, bits);
  const character = run.characters[run.chooserId];
  const leaning = character === undefined ? {} : (CHOICE_LEANING[character] ?? {});
  const kinds = def.choices.map((c) => c.kind);
  const picked = pickWeighted(run.rng, kinds, (kind) => leaning[kind] ?? CHOICE_LEANING_FLOOR);
  const choice = picked.value ?? kinds[0];
  if (choice === undefined) throw new Error(`${def.id} offers no choice`);
  return { choice, rng: picked.state };
}

/** Who the culprit is trying it on: the owner, else whoever is in charge. */
function listenerOf(run: BitRun): CharacterId | undefined {
  const id = run.cast.owner ?? run.cast.authority;
  return id === undefined ? undefined : run.characters[id];
}

/** The chance an excuse or a blame lands. Every other answer always plays. */
export function landChance(run: BitRun, choice: ChoiceKind): number {
  const listener = listenerOf(run);
  const ear = listener === undefined ? 1 : (EXCUSE_EAR[listener] ?? 1);
  const base = choice === 'blame' ? COMEDY_TUNING.blameBase : COMEDY_TUNING.excuseBase;
  const odds = base * ear - COMEDY_TUNING.excusePerRepeat * run.level;
  return Math.min(0.95, Math.max(0.05, odds));
}

/** A ripple as data, made real against this cast. A part with nobody cast in it is dropped. */
function resolveRipple(ripple: RippleDef, cue: Cue): ResolvedRipple {
  const who = (ref: ActorRef): string | undefined => (ref === 'self' ? cue.self : cue.cast[ref]);
  const pairs = <T extends { readonly who: ActorRef }>(
    list: readonly T[] | undefined,
  ): readonly (T & { readonly id: string })[] =>
    (list ?? []).flatMap((item) => {
      const id = who(item.who);
      return id === undefined ? [] : [{ ...item, id }];
    });
  const one = (
    pair: { readonly who: ActorRef; readonly about: ActorRef } | undefined,
  ): readonly { who: string; about: string }[] => {
    if (pair === undefined) return [];
    const a = who(pair.who);
    const b = who(pair.about);
    return a === undefined || b === undefined || a === b ? [] : [{ who: a, about: b }];
  };
  return {
    needs: pairs(ripple.needs).map((n) => ({ who: n.id, deltas: n.deltas })),
    bonds: pairs(ripple.bonds).flatMap((b) => {
      const toward = who(b.toward);
      return toward === undefined || toward === b.id
        ? []
        : [{ who: b.id, toward, warmth: b.warmth ?? 0, trust: b.trust ?? 0 }];
    }),
    grudges: one(ripple.grudge),
    fondness: one(ripple.fond),
    cleanliness: ripple.cleanliness ?? 0,
    patience: ripple.patience ?? 0,
    buys:
      ripple.buy === undefined
        ? []
        : pairs([ripple.buy]).map((b) => ({ who: b.id, buyableId: b.buyableId })),
    cooks:
      ripple.cook === undefined
        ? []
        : pairs([ripple.cook]).map((c) => ({ who: c.id, recipeId: c.recipeId })),
    scars: ripple.scar === undefined ? [] : [ripple.scar],
    clearScars: ripple.clearScar === undefined ? [] : [ripple.clearScar],
    nicknames:
      ripple.nickname === undefined
        ? []
        : pairs([ripple.nickname]).map((n) => ({ who: n.id, name: n.name })),
  };
}

function merge(a: ResolvedRipple, b: ResolvedRipple): ResolvedRipple {
  return {
    needs: [...a.needs, ...b.needs],
    bonds: [...a.bonds, ...b.bonds],
    grudges: [...a.grudges, ...b.grudges],
    fondness: [...a.fondness, ...b.fondness],
    cleanliness: a.cleanliness + b.cleanliness,
    patience: a.patience + b.patience,
    buys: [...a.buys, ...b.buys],
    cooks: [...a.cooks, ...b.cooks],
    scars: [...a.scars, ...b.scars.filter((s) => !a.scars.includes(s))],
    clearScars: [...a.clearScars, ...b.clearScars],
    nicknames: [...a.nicknames, ...b.nicknames],
  };
}

/** The chips the outcome ends on. A receipt is the caller's, once the purse agrees. */
function chipsFor(
  ripple: ResolvedRipple,
  culprit: string,
): readonly { who: string; chip: RippleChip }[] {
  const chips: { who: string; chip: RippleChip }[] = [];
  for (const need of ripple.needs) {
    for (const [key, delta] of Object.entries(need.deltas)) {
      if (delta === undefined || delta === 0) continue;
      chips.push({
        who: need.who,
        chip: { kind: 'need', need: key as keyof typeof need.deltas, up: delta > 0 },
      });
    }
  }
  for (const bond of ripple.bonds) {
    const net = bond.warmth + bond.trust;
    if (net !== 0)
      chips.push({ who: bond.who, chip: { kind: 'bond', withId: bond.toward, up: net > 0 } });
  }
  for (const nick of ripple.nicknames) {
    chips.push({ who: nick.who, chip: { kind: 'nickname', name: nick.name } });
  }
  for (const scar of ripple.scars) chips.push({ who: culprit, chip: { kind: 'scar', scar } });
  if (ripple.patience !== 0) {
    chips.push({ who: culprit, chip: { kind: 'patience', up: ripple.patience > 0 } });
  }
  return chips;
}

/** Who reacts: everybody cast who is not the chooser, then the bystanders. */
function reactors(run: BitRun, only?: readonly string[]): readonly string[] {
  const cast = Object.values(run.cast).filter((id) => id !== run.chooserId);
  const all = [...cast, ...run.bystanders.filter((id) => !cast.includes(id))];
  return only === undefined ? all : all.filter((id) => only.includes(id));
}

function reactionFor(
  character: CharacterId | undefined,
  def: BitDef,
  choice: ChoiceKind,
): ReactionDef {
  const entry = character === undefined ? undefined : REACTIONS[character]?.[def.moment];
  if (entry === undefined) return DEFAULT_REACTION;
  return entry.byChoice?.[choice] ?? entry.base;
}

/**
 * A staged scene's say over an answer (`scriptScene`). Play never passes
 * these: there the room is rolled and everybody in it reacts.
 */
export interface Staging {
  /** Whether an excuse or a blame lands, decided instead of rolled. */
  readonly outcome?: 'landed' | 'flopped';
  /** Only these actors react, in the usual order. */
  readonly reactors?: readonly string[];
}

export interface Resolution {
  readonly stage: ComedyStage;
  readonly ripple: ResolvedRipple;
  readonly memory: FlatMemory;
  readonly director: ComedyDirector;
  readonly clip: ClipLog;
  readonly landed: boolean;
}

/**
 * Plays the answer. The chooser's answer, then one reaction per person in
 * the room, then the chips; the run is closed and the flat goes quiet.
 */
export function resolveBit(
  director: ComedyDirector,
  run: BitRun,
  choice: ChoiceKind,
  memory: FlatMemory,
  nowMinute: number,
  bits: readonly BitDef[] = COMEDY_BITS,
  staging: Staging = {},
): Resolution {
  const def = bitOf(run, bits);
  const picked = def.choices.find((c) => c.kind === choice);
  if (picked === undefined) throw new Error(`${def.id} does not offer ${choice}`);
  let rng = run.rng;
  let landed = true;
  if (picked.flopped !== undefined && staging.outcome !== undefined) {
    landed = staging.outcome === 'landed';
  } else if (picked.flopped !== undefined) {
    const roll = chance(rng, landChance(run, choice));
    rng = roll.state;
    landed = roll.value;
  }
  const outcome = landed ? picked.landed : (picked.flopped ?? picked.landed);
  const cue: Cue = { cast: run.cast, level: run.level };
  const answered = layBeats(outcome.beats, cue);
  let directions: StageDirection[] = [...answered.directions];
  let cursor = answered.endMs;
  let ripple = resolveRipple(outcome.ripple, cue);
  for (const id of def.alreadySaid === true ? [] : reactors(run, staging.reactors)) {
    const reaction = reactionFor(run.characters[id], def, choice);
    const own: Cue = { ...cue, self: id };
    const laid = layBeats(reaction.beats, own, cursor);
    directions = [...directions, ...laid.directions];
    cursor = laid.endMs;
    if (reaction.ripple !== undefined) ripple = merge(ripple, resolveRipple(reaction.ripple, own));
  }
  for (const { who, chip } of chipsFor(ripple, run.cast.culprit ?? run.chooserId)) {
    directions.push({ atMs: cursor, ms: 0, beat: 'chip', who, chip });
  }
  const stage: ComedyStage = { runId: run.runId, bitId: run.bitId, part: 'outcome', directions };
  const next = rememberBit(
    memory,
    { runId: run.runId, bitId: run.bitId, day: run.day, cast: run.cast, choice, landed },
    { nicknames: ripple.nicknames, scars: ripple.scars, clearScars: ripple.clearScars },
  );
  return {
    stage,
    ripple,
    memory: next,
    landed,
    director: {
      ...director,
      rng,
      running: null,
      quietUntil: nowMinute + COMEDY_TUNING.quietMinutes,
    },
    clip: {
      runId: run.runId,
      bitId: run.bitId,
      seed: run.rng.seed,
      startedAt: run.startedAt,
      cast: run.cast,
      choice,
      landed,
      stages: [run.setup, stage],
    },
  };
}
