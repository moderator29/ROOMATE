/**
 * The character a player is building, and the short history behind it.
 *
 * Create is a tool, not a quiz: every change can be stepped back, and one tap
 * can roll a whole valid raccoon. Both of those need the draft to be a value
 * rather than four pieces of component state, so they live here where they
 * can be tested without a browser.
 */

import {
  BUILD_RANGE,
  PLAYABLE_CHARACTERS,
  PERSONALITIES,
  clampBuild,
  getCharacter,
  type CharacterBuild,
  type PlayableCharacterId,
  type PersonalityId,
} from '@roomate/content';
import { nextInt, pick, type RngState } from '@roomate/sim';

export interface Draft {
  /** A draft is what a player will *be*, so only the playable cast fits. */
  readonly characterId: PlayableCharacterId;
  readonly personality: PersonalityId;
  readonly build: CharacterBuild;
  readonly name: string;
}

/** What kind of change made the newest draft. Consecutive ones coalesce. */
export type DraftChange = 'character' | 'personality' | 'build' | 'reset' | 'name' | 'randomise';

export interface DraftHistory {
  /** Oldest first. Every entry is one undo step. */
  readonly past: readonly Draft[];
  readonly current: Draft;
  readonly lastChange: DraftChange | null;
}

/** How many steps back a player may go. Enough for a whole session's fiddling. */
const MAX_HISTORY = 30;

export function createHistory(draft: Draft): DraftHistory {
  return { past: [], current: draft, lastChange: null };
}

export function canUndo(history: DraftHistory): boolean {
  return history.past.length > 0;
}

/**
 * Records a change. Dragging a slider or typing a name fires many times a
 * second, so a run of the same kind of change collapses into one undo step:
 * undo takes back the drag, not the last pixel of it.
 */
export function applyChange(history: DraftHistory, change: DraftChange, next: Draft): DraftHistory {
  const coalesce = history.lastChange === change && (change === 'build' || change === 'name');
  if (coalesce) return { ...history, current: next, lastChange: change };
  const past = [...history.past, history.current].slice(-MAX_HISTORY);
  return { past, current: next, lastChange: change };
}

export function undo(history: DraftHistory): DraftHistory {
  const previous = history.past[history.past.length - 1];
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    current: previous,
    lastChange: null,
  };
}

/** A build value snapped to the range's own step, and kept inside it. */
function rollAxis(
  state: RngState,
  axis: { min: number; max: number; step: number },
): {
  readonly state: RngState;
  readonly value: number;
} {
  const positions = Math.round((axis.max - axis.min) / axis.step) + 1;
  const roll = nextInt(state, positions);
  const raw = axis.min + roll.value * axis.step;
  return { state: roll.state, value: Math.round(raw * 100) / 100 };
}

export interface RandomDraft {
  readonly draft: Draft;
  readonly rng: RngState;
}

/**
 * One tap, one complete raccoon: a cast member, a personality and a build.
 * The name is the player's own, so randomise never touches it.
 */
export function randomiseDraft(current: Draft, rng: RngState): RandomDraft {
  const character = pick(rng, PLAYABLE_CHARACTERS);
  const characterId = character.value?.id ?? current.characterId;
  const personality = pick(character.state, PERSONALITIES);
  const height = rollAxis(personality.state, BUILD_RANGE.height);
  const girth = rollAxis(height.state, BUILD_RANGE.girth);

  return {
    draft: {
      characterId,
      personality: personality.value?.id ?? current.personality,
      build: clampBuild({ height: height.value, girth: girth.value }),
      name: current.name,
    },
    rng: girth.state,
  };
}

/** The build a character starts life with: what a reset control goes back to. */
export function defaultBuildFor(characterId: PlayableCharacterId): CharacterBuild {
  return getCharacter(characterId).build;
}
