/**
 * Dev builds only: `?comedy=<bit id>` (for example `?comedy=missing-milk`)
 * casts that Wave 1 bit from the flat as it is, with the player cast first,
 * and plays it through the real engine: setup, the player's choice, the
 * outcome and the room's reactions. Until the room and the solo game send
 * stages of their own, this is how the presentation is seen and tested.
 */

import { WAVE_1, bitById, type ChoiceKind } from '@roomate/content';
import {
  castBit,
  choiceInCharacter,
  createComedyDirector,
  createFlatMemory,
  createNeeds,
  createRng,
  flatScene,
  resolveBit,
  sceneMinute,
  seedFromString,
  startBit,
  type ComedyStage,
} from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { receiveStage, setHarnessAnswer, setHoldScale } from './stage.ts';

/** How long a flatmate takes over his answer. */
const THINK_MS = 1200;

/**
 * Plays a part slower, for review shots on a slow machine: `&pace=3` holds
 * every beat three times as long. Order and content are untouched.
 */
function paced(stage: ComedyStage, pace: number): ComedyStage {
  if (pace === 1) return stage;
  return {
    ...stage,
    directions: stage.directions.map((d) => ({
      ...d,
      atMs: Math.round(d.atMs * pace),
      ms: Math.round(d.ms * pace),
    })),
  };
}

export function stageHarnessBit(bitId: string, pace = 1): boolean {
  const def = bitById(bitId) ?? WAVE_1[0];
  if (def === undefined) return false;
  const { clock } = useGameStore.getState();
  const character = useProfile.getState().characterId;
  /* Hungry and tired, so a bit that wants a hungry culprit can cast one. */
  const tired = createNeeds({ hunger: 20, energy: 20 });
  const below = def.when.cleanlinessBelow;
  const scene = flatScene({
    day: clock.day,
    minute: clock.minuteOfDay,
    players: [{ id: 'local', character, needs: tired }],
    mateNeeds: {},
    facts: def.when.facts ?? [],
    cleanliness: below === undefined ? 80 : below - 15,
    critical: false,
  });
  /* Everybody home and awake: the harness is for seeing the whole bit. */
  const awake = {
    ...scene,
    actors: scene.actors.map((actor) => ({ ...actor, awake: true, needs: tired })),
  };
  setHoldScale(pace);
  const seed = seedFromString(def.id);
  const tried = castBit(def, awake, createRng(seed));
  if (tried.casting === null) return false;
  const memory = createFlatMemory();
  const run = startBit(def, tried.casting, awake, memory, seed);
  const answer = (choice: ChoiceKind): void => {
    const resolved = resolveBit(
      createComedyDirector(seed),
      run,
      choice,
      memory,
      sceneMinute(awake),
    );
    receiveStage(paced(resolved.stage, pace));
  };
  setHarnessAnswer((runId, choice) => {
    if (runId !== run.runId) return false;
    answer(choice);
    return true;
  });
  receiveStage(paced(run.setup, pace));
  /* A flatmate answers for himself, in character, once the scene reaches the choice. */
  if (!run.chooserIsPlayer) {
    const reached = (run.setup.directions.at(-1)?.atMs ?? 0) * pace;
    window.setTimeout(() => {
      answer(choiceInCharacter(run).choice);
    }, reached + THINK_MS);
  }
  return true;
}
