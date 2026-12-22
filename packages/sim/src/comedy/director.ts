/**
 * The bit director (`docs/design/COMEDY.md` §3.5): one per flat, seeded, so
 * two players watching the same flat see the same bit.
 *
 * It keeps real quiet between bits, never fires in a critical moment, and
 * prefers a bit that uses what is already happening: he is awake at three
 * and he is hungry, and there is labelled food in the fridge. A bit is the
 * flat's own life tipped over the edge, never a cutscene dropped in.
 */

import { COMEDY_BITS, COMEDY_TUNING, type BitDef, type ChoiceKind } from '@roomate/content';
import {
  chance,
  createRng,
  nextInt,
  pickWeighted,
  seedFromString,
  type RngState,
} from '../core/rng.js';
import { scarUp, timesDone, type FlatMemory } from '../ai/memory.js';
import { castBit, type Casting } from './cast.js';
import { layBeats } from './stage.js';
import { sceneMinute, type BitRun, type ComedyScene } from './scene.js';

export interface ComedyDirector {
  /** The flat's seed, mixed into every run's own generator. */
  readonly seed: number;
  readonly rng: RngState;
  readonly day: number;
  readonly firedToday: number;
  /** No bit starts before this absolute sim minute. */
  readonly quietUntil: number;
  /** The director looks again at this absolute sim minute. */
  readonly nextCheckAt: number;
  /** Bit id to the last day it fired, for cooldowns. */
  readonly lastFiredDay: Readonly<Record<string, number>>;
  /** The run waiting on its choice, if any. One bit at a time. */
  readonly running: BitRun | null;
}

export function createComedyDirector(seed: number): ComedyDirector {
  return {
    seed,
    rng: createRng(seed),
    day: 0,
    firedToday: 0,
    quietUntil: 0,
    nextCheckAt: 0,
    lastFiredDay: {},
    running: null,
  };
}

function inHours(def: BitDef, minute: number): boolean {
  const hours = def.when.hours;
  if (hours === undefined) return true;
  const hour = minute / 60;
  return hours.from <= hours.to
    ? hour >= hours.from && hour < hours.to
    : hour >= hours.from || hour < hours.to;
}

/** Whether the flat as it is could host this bit, before anybody is cast. */
export function bitFits(
  def: BitDef,
  scene: ComedyScene,
  memory: FlatMemory,
  director: Pick<ComedyDirector, 'lastFiredDay'>,
): boolean {
  if (!inHours(def, scene.minute)) return false;
  const when = def.when;
  if (when.cleanlinessBelow !== undefined && scene.cleanliness >= when.cleanlinessBelow) {
    return false;
  }
  if ((when.facts ?? []).some((fact) => !scene.facts.includes(fact))) return false;
  if ((when.withoutFacts ?? []).some((fact) => scene.facts.includes(fact))) return false;
  if (when.withoutScar !== undefined && scarUp(memory, when.withoutScar, scene.day)) return false;
  const last = director.lastFiredDay[def.id];
  return last === undefined || scene.day - last >= def.cooldownDays;
}

/** Starts a bit that has been cast: its setup, its choice, its own generator. */
export function startBit(
  def: BitDef,
  casting: Casting,
  scene: ComedyScene,
  memory: FlatMemory,
  flatSeed: number,
): BitRun {
  const runId = `d${String(scene.day)}-${String(scene.minute)}-${def.id}`;
  const culprit = casting.cast.culprit;
  const level = culprit === undefined ? 0 : timesDone(memory, def.id, culprit, scene.day);
  const laid = layBeats(def.setup, { cast: casting.cast, level });
  const chooserId = casting.cast[def.chooser];
  if (chooserId === undefined) throw new Error(`${def.id} cast without its chooser`);
  const chooser = scene.actors.find((a) => a.id === chooserId);
  const characters: Record<string, (typeof scene.actors)[number]['character']> = {};
  for (const a of scene.actors) characters[a.id] = a.character;
  const options = def.choices.map((c) => ({ kind: c.kind, label: c.label }));
  return {
    runId,
    bitId: def.id,
    day: scene.day,
    startedAt: sceneMinute(scene),
    cast: casting.cast,
    bystanders: casting.bystanders,
    characters,
    level,
    chooserId,
    chooserIsPlayer: chooser?.isPlayer ?? false,
    rng: createRng(flatSeed ^ seedFromString(runId)),
    setup: {
      runId,
      bitId: def.id,
      part: 'setup',
      directions: [...laid.directions, { atMs: laid.endMs, ms: 0, beat: 'choice', chooserId }],
      choice: { chooserId, options, timeoutMinutes: COMEDY_TUNING.choiceTimeoutMinutes },
    },
  };
}

/**
 * How long after the arrival the director first looks, in sim minutes: drawn
 * from the flat's seed alone, so waiting takes nothing from its dice.
 */
export function firstLookMinutes(seed: number): number {
  const spread = nextInt(createRng(seed), COMEDY_TUNING.checkEveryMinutes).value;
  return COMEDY_TUNING.arrival.settleMinutes + spread;
}

export interface ComedyTick {
  readonly director: ComedyDirector;
  /** A bit that started on this tick. Its setup goes to the clients. */
  readonly started: BitRun | null;
}

/**
 * Gives the director its look at the flat. Call it every sim tick; it only
 * looks every `checkEveryMinutes`, and starts at most one bit.
 */
export function tickComedy(
  director: ComedyDirector,
  scene: ComedyScene,
  memory: FlatMemory,
  bits: readonly BitDef[] = COMEDY_BITS,
): ComedyTick {
  const now = sceneMinute(scene);
  let next: ComedyDirector =
    scene.day === director.day ? director : { ...director, day: scene.day, firedToday: 0 };
  const idle = { director: next, started: null };
  if (scene.arriving === true) {
    const due = now + firstLookMinutes(next.seed);
    return due <= next.nextCheckAt
      ? idle
      : { director: { ...next, nextCheckAt: due }, started: null };
  }
  if (now < next.nextCheckAt) return idle;
  next = { ...next, nextCheckAt: now + COMEDY_TUNING.checkEveryMinutes };
  if (scene.critical || next.running !== null) return { director: next, started: null };
  if (next.firedToday >= COMEDY_TUNING.maxPerDay || now < next.quietUntil) {
    return { director: next, started: null };
  }
  const take = chance(next.rng, COMEDY_TUNING.takeChance);
  next = { ...next, rng: take.state };
  if (!take.value) return { director: next, started: null };

  let rng = next.rng;
  const castable: { def: BitDef; casting: Casting }[] = [];
  for (const def of bits) {
    if (!bitFits(def, scene, memory, next)) continue;
    const tried = castBit(def, scene, rng);
    rng = tried.rng;
    if (tried.casting !== null) castable.push({ def, casting: tried.casting });
  }
  const picked = pickWeighted(
    rng,
    castable,
    (c) =>
      c.def.weight * (c.def.when.culpritLow === undefined ? 1 : COMEDY_TUNING.alreadyHappening),
  );
  next = { ...next, rng: picked.state };
  if (picked.value === undefined) return { director: next, started: null };
  const run = startBit(picked.value.def, picked.value.casting, scene, memory, next.seed);
  return {
    director: {
      ...next,
      firedToday: next.firedToday + 1,
      lastFiredDay: { ...next.lastFiredDay, [run.bitId]: scene.day },
      running: run,
    },
    started: run,
  };
}

/** Whether a choice is one this run offers. The server checks every intent. */
export function offers(
  run: BitRun,
  choice: ChoiceKind,
  bits: readonly BitDef[] = COMEDY_BITS,
): boolean {
  const def = bits.find((b) => b.id === run.bitId);
  return def?.choices.some((c) => c.kind === choice) ?? false;
}
