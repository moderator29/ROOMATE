/**
 * The playable cast.
 *
 * Names are role names until the founder supplies real ones; they live here so
 * that renaming the cast is a one-file change. Every visual field is taken from
 * the approved T-pose images in docs/refs/characters/.
 */

export type CharacterId = 'boss' | 'billpayer' | 'freeloader' | 'landlord';

/**
 * How a raccoon is built.
 *
 * Both numbers multiply the model contract's 1.1 m raccoon: `height` scales
 * it up and down, `girth` scales width and depth. The scene applies them as
 * `scale.set(girth, height, girth)` on the character's wrapper, so a value of
 * 1 is the raccoon exactly as it was generated.
 *
 * Tuning, not magic numbers: the range is deliberately narrow so that no
 * raccoon reads as a different species, however a player sets the sliders.
 */
export interface CharacterBuild {
  readonly height: number;
  readonly girth: number;
}

/** What a player may set a build to, and the step a slider moves in. */
export const BUILD_RANGE = {
  height: { min: 0.86, max: 1.18, step: 0.01 },
  girth: { min: 0.88, max: 1.16, step: 0.01 },
} as const;

/** The build a character is drawn with before a player edits it. */
export const DEFAULT_BUILD: CharacterBuild = { height: 1, girth: 1 };

/** Keeps a stored or hand-edited build inside the range above. */
export function clampBuild(build: CharacterBuild): CharacterBuild {
  const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value));
  return {
    height: clamp(build.height, BUILD_RANGE.height.min, BUILD_RANGE.height.max),
    girth: clamp(build.girth, BUILD_RANGE.girth.min, BUILD_RANGE.girth.max),
  };
}

export interface CharacterDef {
  readonly id: CharacterId;
  /** Shown in the picker and on nameplates. */
  readonly name: string;
  /** One short line for the picker card. Twelve words or fewer. */
  readonly tagline: string;
  /** Path under apps/client/public, or null while the model is not yet made. */
  readonly model: string | null;
  /** Fallback body tint for CapsuleRig, sampled from the approved image. */
  readonly furColour: string;
  /** Accent used on the picker card, sampled from the character's outfit. */
  readonly accentColour: string;
  /** Playable: has a finished model and appears in the picker. */
  readonly playable: boolean;
  /** The character's own height and build, before the player edits them. */
  readonly build: CharacterBuild;
}

export const CHARACTERS: readonly CharacterDef[] = [
  {
    id: 'boss',
    name: 'The Boss',
    tagline: 'Runs the flat. Pays for none of it.',
    model: '/assets/raccoon/boss.glb',
    furColour: '#6b4330',
    accentColour: '#d9a227',
    playable: true,
    // The Boss carries himself bigger than everyone else in the flat.
    build: { height: 1.06, girth: 1.08 },
  },
  {
    id: 'billpayer',
    name: 'The Bill-Payer',
    tagline: 'Keeps the lights on. Keeps the receipts.',
    model: '/assets/raccoon/billpayer.glb',
    furColour: '#8c8189',
    accentColour: '#2f3a56',
    playable: true,
    // Lean and upright: the one who stands straight at the rent meeting.
    build: { height: 1.04, girth: 0.93 },
  },
  {
    id: 'freeloader',
    name: 'The Freeloader',
    tagline: 'Eats your food. Calls it sharing.',
    model: '/assets/raccoon/freeloader.glb',
    furColour: '#8a5a37',
    accentColour: '#f0a92b',
    playable: true,
    // Shorter and heavier, which is what living off other people's food does.
    build: { height: 0.94, girth: 1.1 },
  },
  {
    id: 'landlord',
    name: 'The Landlord',
    tagline: 'Knocks on rent day. Never on any other.',
    model: null,
    furColour: '#7d7a78',
    accentColour: '#8d3b34',
    playable: false,
    build: { height: 1.02, girth: 1.02 },
  },
] as const;

/** A character a player can actually be, and so is guaranteed to have a model. */
export interface PlayableCharacter extends CharacterDef {
  readonly model: string;
}

function isPlayableCharacter(character: CharacterDef): character is PlayableCharacter {
  return character.playable && character.model !== null;
}

const [firstPlayableCharacter, ...otherPlayableCharacters] = CHARACTERS.filter(isPlayableCharacter);

if (!firstPlayableCharacter) {
  throw new Error('No character is playable: none has both the flag and a model file.');
}

/**
 * Typed non-empty, so callers can take the first entry as a fallback without a
 * null check. characters.test.ts asserts the cast is the three raccoons.
 */
export const PLAYABLE_CHARACTERS: readonly [PlayableCharacter, ...PlayableCharacter[]] = [
  firstPlayableCharacter,
  ...otherPlayableCharacters,
];

/** The pick a player gets before they choose anything. */
export const DEFAULT_CHARACTER_ID: CharacterId = 'boss';

export function getCharacter(id: CharacterId): CharacterDef {
  const found = CHARACTERS.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown character: ${id}`);
  return found;
}
