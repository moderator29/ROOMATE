/**
 * The playable cast.
 *
 * Names are role names until the founder supplies real ones; they live here so
 * that renaming the cast is a one-file change. Every visual field is taken from
 * the approved T-pose images in docs/refs/characters/.
 */

export type CharacterId = 'boss' | 'billpayer' | 'freeloader' | 'landlord';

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
  /** Available in the Stage 0 demo picker. */
  readonly inDemo: boolean;
}

export const CHARACTERS: readonly CharacterDef[] = [
  {
    id: 'boss',
    name: 'The Boss',
    tagline: 'Runs the flat. Pays for none of it.',
    model: '/assets/raccoon/boss.glb',
    furColour: '#6b4330',
    accentColour: '#d9a227',
    inDemo: true,
  },
  {
    id: 'billpayer',
    name: 'The Bill-Payer',
    tagline: 'Keeps the lights on. Keeps the receipts.',
    model: '/assets/raccoon/billpayer.glb',
    furColour: '#8c8189',
    accentColour: '#2f3a56',
    inDemo: true,
  },
  {
    id: 'freeloader',
    name: 'The Freeloader',
    tagline: 'Eats your food. Calls it sharing.',
    model: '/assets/raccoon/freeloader.glb',
    furColour: '#8a5a37',
    accentColour: '#f0a92b',
    inDemo: true,
  },
  {
    id: 'landlord',
    name: 'The Landlord',
    tagline: 'Knocks on rent day. Never on any other.',
    model: null,
    furColour: '#7d7a78',
    accentColour: '#8d3b34',
    inDemo: false,
  },
] as const;

/** A character that is in the demo, and so is guaranteed to have a model. */
export interface DemoCharacter extends CharacterDef {
  readonly model: string;
}

function isDemoCharacter(character: CharacterDef): character is DemoCharacter {
  return character.inDemo && character.model !== null;
}

const [firstDemoCharacter, ...otherDemoCharacters] = CHARACTERS.filter(isDemoCharacter);

if (!firstDemoCharacter) {
  throw new Error('The demo cast is empty: no character has both inDemo and a model file.');
}

/**
 * Typed non-empty, so callers can take the first entry as a fallback without a
 * null check. characters.test.ts asserts the cast is the three raccoons.
 */
export const DEMO_CHARACTERS: readonly [DemoCharacter, ...DemoCharacter[]] = [
  firstDemoCharacter,
  ...otherDemoCharacters,
];

/** The pick a player gets before they choose anything. */
export const DEFAULT_CHARACTER_ID: CharacterId = 'boss';

export function getCharacter(id: CharacterId): CharacterDef {
  const found = CHARACTERS.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown character: ${id}`);
  return found;
}
