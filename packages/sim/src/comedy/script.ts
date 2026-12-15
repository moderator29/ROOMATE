/**
 * A staged scene, played through the real engine (`SceneScriptDef` in
 * `packages/content/src/comedy/script.ts`).
 *
 * Each act is started and answered exactly as the director would start and
 * answer it in play (`startBit`, `resolveBit`): the library's setup, its
 * answer, the room's reactions in character and the ripple they leave. The
 * scene only fixes the cast, the answer and whether it lands, and lays the
 * acts end to end on one clock, with the scene's own business before, in
 * the middle of and after each. The flat's memory runs through it, so a
 * second act knows what the first one did.
 *
 * Pure and seeded: the same script plays the same, frame for frame.
 */

import {
  COMEDY_BITS,
  type BitDef,
  type BitRole,
  type CharacterId,
  type ChoiceKind,
  type SceneActDef,
  type SceneScriptDef,
  type StageDirection,
} from '@roomate/content';
import { seedFromString } from '../core/rng.js';
import { createFlatMemory, type FlatMemory } from '../ai/memory.js';
import { createNeeds } from '../needs/needs.js';
import { createComedyDirector, startBit } from './director.js';
import { resolveBit } from './resolve.js';
import { layBeats, type Cue } from './stage.js';
import type { ComedyScene, ResolvedRipple } from './scene.js';

/** One act as it was played. Times are on the scene's clock, in milliseconds. */
export interface ScriptedAct {
  readonly bitId: string;
  readonly runId: string;
  readonly startMs: number;
  /** Where the choice is put: the end of the setup. */
  readonly choiceMs: number;
  readonly endMs: number;
  readonly choice: ChoiceKind;
  readonly landed: boolean;
  /** What the answer and the reactions did, for the caller to put through the real game. */
  readonly ripple: ResolvedRipple;
}

export interface ScriptedScene {
  readonly scriptId: string;
  /** Every direction of every act, in the order it plays. */
  readonly directions: readonly StageDirection[];
  readonly acts: readonly ScriptedAct[];
  readonly endMs: number;
  /** The flat's memory after the scene: nicknames earned, bits remembered. */
  readonly memory: FlatMemory;
  /** Who each actor is. In a scene the actor id is the character id. */
  readonly characters: Readonly<Record<string, CharacterId>>;
}

function shifted(directions: readonly StageDirection[], byMs: number): readonly StageDirection[] {
  return directions.map((d) => ({ ...d, atMs: d.atMs + byMs }));
}

function endOf(directions: readonly StageDirection[], from: number): number {
  return directions.reduce((end, d) => Math.max(end, d.atMs + d.ms), from);
}

function bitFor(act: SceneActDef, bits: readonly BitDef[]): BitDef {
  const def = bits.find((b) => b.id === act.bitId);
  if (def === undefined) throw new Error(`No bit called ${act.bitId}`);
  return def;
}

/** The flat as the scene sets it: everybody in it is home and awake. */
function sceneOf(script: SceneScriptDef, atMs: number): ComedyScene {
  return {
    day: script.day,
    minute: (script.minute + Math.floor(atMs / 60_000)) % 1440,
    actors: script.cast.map((member) => ({
      id: member.character,
      character: member.character,
      isPlayer: false,
      awake: true,
      home: true,
      needs: createNeeds(),
    })),
    facts: [],
    cleanliness: 60,
    critical: false,
  };
}

/** Plays a script through the engine, act by act, on one clock. */
export function scriptScene(
  script: SceneScriptDef,
  bits: readonly BitDef[] = COMEDY_BITS,
  memory: FlatMemory = createFlatMemory(),
): ScriptedScene {
  const seed = seedFromString(script.seed);
  let director = createComedyDirector(seed);
  let flat = memory;
  let cursor = 0;
  const directions: StageDirection[] = [];
  const acts: ScriptedAct[] = [];
  for (const act of script.acts) {
    const def = bitFor(act, bits);
    const startMs = cursor + act.gapMs;
    const cast: Partial<Record<BitRole, string>> = { ...act.cast };
    const cue: Cue = { cast, level: 0 };
    const lead = layBeats(act.lead ?? [], cue, startMs);
    directions.push(...lead.directions);

    const scene = sceneOf(script, lead.endMs);
    const run = startBit(def, { cast, bystanders: [] }, scene, flat, seed);
    const setup = shifted(run.setup.directions, lead.endMs);
    directions.push(...setup);
    const choiceMs = endOf(setup, lead.endMs);

    const interlude = layBeats(act.interlude ?? [], { ...cue, level: run.level }, choiceMs);
    directions.push(...interlude.directions);

    const reactors =
      act.reactors === undefined
        ? undefined
        : act.reactors.flatMap((role) => {
            const id = cast[role];
            return id === undefined ? [] : [id];
          });
    const resolved = resolveBit(director, run, act.choice, flat, scene.minute, bits, {
      outcome: act.outcome,
      ...(reactors === undefined ? {} : { reactors }),
    });
    const outcome = shifted(resolved.stage.directions, interlude.endMs);
    directions.push(...outcome);

    const after = layBeats(act.after ?? [], cue, endOf(outcome, interlude.endMs));
    directions.push(...after.directions);

    director = resolved.director;
    flat = resolved.memory;
    cursor = after.endMs;
    acts.push({
      bitId: def.id,
      runId: run.runId,
      startMs,
      choiceMs,
      endMs: cursor,
      choice: act.choice,
      landed: resolved.landed,
      ripple: resolved.ripple,
    });
  }
  const characters: Record<string, CharacterId> = {};
  for (const member of script.cast) characters[member.character] = member.character;
  return {
    scriptId: script.id,
    directions: [...directions].sort((a, b) => a.atMs - b.atMs),
    acts,
    endMs: cursor,
    memory: flat,
    characters,
  };
}
