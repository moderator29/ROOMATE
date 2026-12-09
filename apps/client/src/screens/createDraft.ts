/**
 * The character a player is building, and the short history behind it.
 *
 * Create is a tool, not a quiz: every change can be stepped back, and one tap
 * can roll a whole valid raccoon. Both of those need the draft to be a value
 * rather than seven pieces of component state, so they live here where they
 * can be tested without a browser.
 *
 * A draft is also an outfit. The accessories a player picks are real
 * catalogue items, so `outfitFrom` turns a finished draft into the things
 * the scene hangs on the rig — what you build here is what walks into the
 * flat.
 *
 * There is no top and no bottoms here, on purpose. Every modelled raccoon
 * wears his clothes baked into his own mesh, and the garment shells could
 * not cover them: on the stage a hoodie came out as a collar in the Boss's
 * fur and a lampshade on the Bill-Payer, while the panel claimed he wore
 * one. A pick the preview ignores is a lie, so the creator offers only what
 * it can show, and the raccoon row is where the outfit is chosen.
 */

import {
  BUILD_PRESETS,
  accessoriesFor,
  accessoriesIn,
  fitAccessories,
  toggleAccessory,
  NO_LOOK,
  PLAYABLE_CHARACTERS,
  PERSONALITIES,
  RACCOON_NAMES,
  clampBuild,
  getCharacter,
  type CharacterBuild,
  type LookChoice,
  type Outfit,
  type PlayableCharacterId,
  type PersonalityId,
} from '@roomate/content';
import { pick, type RngState } from '@roomate/sim';

export interface Draft {
  /** A draft is what a player will *be*, so only the playable cast fits. */
  readonly characterId: PlayableCharacterId;
  readonly personality: PersonalityId;
  readonly build: CharacterBuild;
  readonly name: string;
  /** Everything else on, one per slot: shades, a cap, a chain, slippers. */
  readonly accessoryIds: readonly string[];
}

/** What kind of change made the newest draft. Consecutive ones coalesce. */
export type DraftChange = 'character' | 'personality' | 'build' | 'look' | 'name' | 'randomise';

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
 * A different raccoon, keeping every pick he can wear and quietly dropping
 * the ones he cannot: eyewear, for a raccoon whose art has his own on.
 */
export function withCharacter(draft: Draft, characterId: PlayableCharacterId): Draft {
  return { ...draft, characterId, accessoryIds: fitAccessories(characterId, draft.accessoryIds) };
}

/**
 * Records a change. Typing a name fires once a keystroke, so a run of the
 * same kind of change collapses into one undo step: undo takes back the
 * word, not the last letter of it.
 */
export function applyChange(history: DraftHistory, change: DraftChange, next: Draft): DraftHistory {
  const coalesce = history.lastChange === change && change === 'name';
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

export interface RandomDraft {
  readonly draft: Draft;
  readonly rng: RngState;
}

/** The id of one entry of a row, drawn with the sim's own generator. */
function rollId(
  state: RngState,
  row: readonly LookChoice[],
  fallback: string,
): { readonly state: RngState; readonly value: string } {
  const rolled = pick(state, row);
  return { state: rolled.state, value: rolled.value?.id ?? fallback };
}

/**
 * One tap, one complete raccoon: a cast member, a personality, a build and a
 * few accessories. The name is the player's own, so randomise never touches it
 * — the dice beside the field is what rolls that.
 */
export function randomiseDraft(current: Draft, rng: RngState): RandomDraft {
  const character = pick(rng, PLAYABLE_CHARACTERS);
  const characterId = character.value?.id ?? current.characterId;
  const personality = pick(character.state, PERSONALITIES);
  const preset = pick(personality.state, BUILD_PRESETS);
  // Two draws from the accessories row, so a rolled raccoon can come back in
  // shades and a hat. Two of a kind cancel out, which is a bare head: the
  // roll is allowed to give you nothing as well.
  const row = accessoriesFor(characterId);
  const first = rollId(preset.state, row, NO_LOOK);
  const second = rollId(first.state, row, NO_LOOK);

  return {
    draft: {
      characterId,
      personality: personality.value?.id ?? current.personality,
      build: clampBuild(preset.value?.build ?? current.build),
      name: current.name,
      accessoryIds: toggleAccessory(toggleAccessory([], first.value), second.value),
    },
    rng: second.state,
  };
}

export interface RolledName {
  readonly name: string;
  readonly rng: RngState;
}

/** The dice beside the name field. Never rolls the name already in it. */
export function rollName(current: string, rng: RngState): RolledName {
  let state = rng;
  for (let tries = 0; tries < 8; tries += 1) {
    const rolled = pick(state, RACCOON_NAMES);
    state = rolled.state;
    if (rolled.value !== undefined && rolled.value !== current.trim()) {
      return { name: rolled.value, rng: state };
    }
  }
  return { name: current, rng: state };
}

/** The build a character starts life with: what a reset control goes back to. */
export function defaultBuildFor(characterId: PlayableCharacterId): CharacterBuild {
  return getCharacter(characterId).build;
}

/**
 * What the draft is wearing, by slot.
 *
 * An accessory may be a hat, a scarf or a pair of slippers, so the row says
 * which slot it lands in rather than the screen assuming one.
 */
export function outfitFrom(draft: Draft): Outfit {
  const chosen = accessoriesIn(fitAccessories(draft.characterId, draft.accessoryIds));
  const outfit: Record<string, string> = {};
  for (const look of chosen) {
    if (look.id === NO_LOOK || look.slot === null) continue;
    outfit[look.slot] = look.id;
  }
  return outfit;
}
