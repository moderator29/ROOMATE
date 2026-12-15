/**
 * What every comedy moment sounds like: one table, read by the game's
 * comedy runtime (`apps/client/src/comedy/sound/`) and by the tool that
 * builds the pitch films' soundtracks (`tools/audio/film-sound.ts`), so a
 * slip sounds the same in the flat as it does on the film.
 *
 * A cue names a sound and a moment, in seconds from the start of what
 * fires it (a clip, a sting, a door). A sound is either one of the game's
 * own recordings under `public/assets/audio` (`file`, with `takes` when it
 * has several) or one built in code (`synth`, `apps/client/src/audio/synth/`)
 * for the few the library has no recording of: a thud, a clap, a slap, the
 * comic stings, munching, snow underfoot, a whoosh.
 *
 * Controls never appear here: a button makes no sound.
 */

import type { ComedySting } from './types.js';
import type { StageClip } from './perform.js';
import type { GestureKind } from '../interactions.js';

/** The sounds built in code. Each is deterministic: the same id gives the same samples. */
export const SYNTH_SOUNDS = [
  'thud',
  'clap',
  'slap',
  'whoosh',
  'snow-puff',
  'snow-crunch',
  'tiptoe',
  'munch',
  'clink',
  'cardboard',
  'sting-catch',
  'sting-double',
  'sting-reveal',
  'sting-trombone',
  'hmm',
] as const;
export type SynthSound = (typeof SYNTH_SOUNDS)[number];

/** A sound a cue can play: a recording, or one built in code. */
export type CueSoundDef =
  | {
      /** The file's name under `public/assets/audio`, without `.mp3` (or `-n.mp3` with takes). */
      readonly file: string;
      /** Takes `-1` to `-n`, picked between so a repeat never machine-guns. */
      readonly takes?: number;
      readonly gain: number;
      /** Playback rate: under 1 is lower and slower. */
      readonly rate?: number;
    }
  | { readonly synth: SynthSound; readonly gain: number; readonly rate?: number };

export const CUE_SOUND_IDS = [
  // Built in code.
  'thud',
  'clap',
  'slap',
  'whoosh',
  'snowPuff',
  'snowCrunch',
  'tiptoe',
  'munch',
  'clink',
  'cardboard',
  'stingCatch',
  'stingDouble',
  'stingReveal',
  'stingTrombone',
  'hmm',
  // The game's own recordings.
  'fridgeOpen',
  'fridgeClose',
  'phoneBuzz',
  'neighbourLaugh',
  'clatter',
  'cloth',
  'alarm',
  'stepWood',
  'stepRug',
  'stepSlipper',
  'stepBare',
  'stepStone',
] as const;
export type CueSoundId = (typeof CUE_SOUND_IDS)[number];

export const CUE_SOUNDS: Readonly<Record<CueSoundId, CueSoundDef>> = {
  thud: { synth: 'thud', gain: 0.95 },
  clap: { synth: 'clap', gain: 0.6 },
  slap: { synth: 'slap', gain: 0.55 },
  whoosh: { synth: 'whoosh', gain: 0.55 },
  snowPuff: { synth: 'snow-puff', gain: 0.6 },
  snowCrunch: { synth: 'snow-crunch', gain: 0.42 },
  tiptoe: { synth: 'tiptoe', gain: 0.32 },
  munch: { synth: 'munch', gain: 0.5 },
  clink: { synth: 'clink', gain: 0.35 },
  cardboard: { synth: 'cardboard', gain: 0.5 },
  stingCatch: { synth: 'sting-catch', gain: 0.55 },
  stingDouble: { synth: 'sting-double', gain: 0.5 },
  stingReveal: { synth: 'sting-reveal', gain: 0.45 },
  stingTrombone: { synth: 'sting-trombone', gain: 0.5 },
  hmm: { synth: 'hmm', gain: 0.35 },
  fridgeOpen: { file: 'fridge-open', gain: 0.75 },
  fridgeClose: { file: 'fridge-close', gain: 0.8 },
  phoneBuzz: { file: 'phone-buzz', gain: 0.45 },
  neighbourLaugh: { file: 'neighbour-laugh', gain: 0.5 },
  clatter: { file: 'clatter', gain: 0.5 },
  cloth: { file: 'cloth', gain: 0.45 },
  alarm: { file: 'alarm', gain: 0.5 },
  stepWood: { file: 'pad-board', takes: 3, gain: 0.32 },
  stepRug: { file: 'pad-rug', takes: 3, gain: 0.3 },
  stepSlipper: { file: 'step-slipper', takes: 3, gain: 0.32 },
  stepBare: { file: 'step-bare', takes: 3, gain: 0.3 },
  stepStone: { file: 'pad-stone', takes: 3, gain: 0.3 },
};

/** One sound at a moment: seconds after whatever fires it. */
export interface CueHit {
  readonly at: number;
  readonly sound: CueSoundId;
  /** On top of the sound's own gain. */
  readonly gain?: number;
}

/** The claps of a slow clap: steady, then two quick ones. */
const SLOW_CLAP: readonly CueHit[] = [0.25, 0.85, 1.45, 2.05, 2.5, 2.8].map((at) => ({
  at,
  sound: 'clap' as const,
}));

/** Chewing: a bite, then the jaw going. */
const MUNCHING: readonly CueHit[] = [0.1, 0.55, 0.95, 1.4, 1.8, 2.3, 2.7, 3.2].map((at, i) => ({
  at,
  sound: 'munch' as const,
  gain: i === 0 ? 1 : 0.75,
}));

/**
 * The sounds a clip makes, by seconds into it (`AUTHORED_CLIP_DEFS` gives the
 * poses those moments land on). A clip that loops makes them once each
 * time it starts.
 */
export const CLIP_CUES: Readonly<Partial<Record<StageClip, readonly CueHit[]>>> = {
  'slip-fall': [
    { at: 0.15, sound: 'whoosh' },
    { at: 0.62, sound: 'thud' },
    { at: 0.66, sound: 'snowPuff', gain: 0.8 },
  ],
  facepalm: [{ at: 0.42, sound: 'slap' }],
  'high-five': [{ at: 0.75, sound: 'clap', gain: 1.2 }],
  'caught-freeze': [{ at: 0, sound: 'stingCatch' }],
  'double-take': [{ at: 1.0, sound: 'stingDouble' }],
  eat: MUNCHING,
  'fake-call': [{ at: 0.1, sound: 'phoneBuzz' }],
  phone: [{ at: 0.1, sound: 'phoneBuzz', gain: 0.8 }],
  cheer: SLOW_CLAP,
  'hide-behind-back': [{ at: 0.2, sound: 'cloth' }],
  'react-jump': [{ at: 0.05, sound: 'stingDouble', gain: 0.7 }],
  'hand-over': [{ at: 0.6, sound: 'cloth', gain: 0.8 }],
  receive: [{ at: 0.5, sound: 'cloth', gain: 0.7 }],
  hug: [{ at: 0.8, sound: 'cloth', gain: 0.9 }],
};

/** The small idle gestures (`GestureKind`): most are silent. */
export const GESTURE_CUES: Readonly<Partial<Record<GestureKind, readonly CueHit[]>>> = {
  notice: [{ at: 0.05, sound: 'hmm', gain: 0.6 }],
};

/** The comedy stings (`ComedySting`), as the films and the game play them. */
export const STING_CUES: Readonly<Record<ComedySting, readonly CueHit[]>> = {
  catch: [{ at: 0, sound: 'stingCatch' }],
  fall: [{ at: 0, sound: 'whoosh' }],
  reveal: [{ at: 0, sound: 'stingReveal' }],
  trombone: [{ at: 0.35, sound: 'stingTrombone' }],
  alarm: [{ at: 0, sound: 'alarm' }],
};

/** What the stage's own pieces do. */
export const PROP_CUES = {
  fridgeOpen: [
    { at: 0, sound: 'fridgeOpen' },
    { at: 0.55, sound: 'clink', gain: 0.8 },
    { at: 0.8, sound: 'clink', gain: 0.5 },
  ],
  fridgeClose: [
    { at: 0.2, sound: 'clink', gain: 0.6 },
    { at: 0.45, sound: 'fridgeClose' },
  ],
  /** A slice lifted out of its box. */
  sliceTaken: [{ at: 0, sound: 'cardboard' }],
  /** A body landing in a snow pile. */
  fallInSnow: [
    { at: 0, sound: 'thud' },
    { at: 0.04, sound: 'snowPuff' },
  ],
  /** Feet going on ice: a skid in the snow. */
  slipOnIce: [
    { at: 0, sound: 'snowCrunch', gain: 1.3 },
    { at: 0.09, sound: 'snowCrunch', gain: 0.9 },
  ],
} as const satisfies Readonly<Record<string, readonly CueHit[]>>;
export type PropCue = keyof typeof PROP_CUES;

/** What the floor is, for footsteps. Raccoons are barefoot unless a scene says. */
/**
 * How far a scene played out in the world carries: full within `fullM` of
 * the player's ear, fading to nothing at `silentM`. Metres.
 */
export const SCENE_HEARING = { fullM: 8, silentM: 40 } as const;

export type SceneFloor = 'wood' | 'rug' | 'snow' | 'slipper' | 'bare' | 'stone';

export const SCENE_STEP_SOUND: Readonly<Record<SceneFloor, CueSoundId>> = {
  wood: 'stepWood',
  rug: 'stepRug',
  snow: 'snowCrunch',
  slipper: 'stepSlipper',
  bare: 'stepBare',
  stone: 'stepStone',
};

export const SCENE_STEPS = {
  /** Metres a raccoon covers in one step at a walk. */
  strideM: 0.42,
  /** A sneak is softer and its stride shorter. */
  sneakStrideM: 0.3,
  sneakGain: 0.45,
  /** What a sneaking foot sounds like, on any floor. */
  sneakSound: 'tiptoe',
  /** Under this speed, metres a second, a raccoon is not walking. */
  minSpeed: 0.15,
} as const;

/** One layer of a film's bed: a recording looped, or music built in code. */
export interface BedLayer {
  readonly file?: string;
  readonly music?: 'night' | 'winter';
  readonly gain: number;
  readonly rate?: number;
  /** Low-pass, hertz: distance and walls. */
  readonly lowpassHz?: number;
  /** Seconds into the file to start, so two layers of one file do not phase. */
  readonly offset?: number;
}

/** The bed under a film: the room or the street, and the music. */
export interface FilmBed {
  readonly ambience: readonly BedLayer[];
  readonly music: BedLayer;
  /** How far the music dips under a voice, decibels. */
  readonly duckDb: number;
  /** And the ambience. */
  readonly ambienceDuckDb: number;
  /** The floor everybody walks on. */
  readonly surface: SceneFloor;
  /** Loudness the mix is brought to, LUFS. */
  readonly lufs: number;
}

export const FILM_BEDS = {
  /** Flat 3B at 3am: the room's hush, the fridge, the city through the glass. */
  apartment: {
    ambience: [
      { file: 'tone-room', gain: 0.36 },
      { file: 'fridge-hum', gain: 0.2, lowpassHz: 3000 },
      { file: 'tone-night-city', gain: 0.16, lowpassHz: 1400 },
      { file: 'tone-night', gain: 0.13, lowpassHz: 2500, offset: 3 },
    ],
    music: { music: 'night', gain: 0.24 },
    duckDb: 8,
    ambienceDuckDb: 3,
    surface: 'wood',
    lufs: -16,
  },
  /** The Row in the snow: wind, the hush of it, traffic a street away. */
  city: {
    ambience: [
      { file: 'wind-light', gain: 0.36 },
      { file: 'wind-light', gain: 0.22, rate: 0.85, offset: 7, lowpassHz: 1800 },
      { file: 'tone-ring-road', gain: 0.16, lowpassHz: 900 },
      { file: 'tone-night-city', gain: 0.12, lowpassHz: 1200 },
    ],
    music: { music: 'winter', gain: 0.23 },
    duckDb: 8,
    ambienceDuckDb: 3,
    surface: 'snow',
    lufs: -16,
  },
  /** The character showcase: a quiet room and the night music. */
  characters: {
    ambience: [{ file: 'tone-room', gain: 0.45 }],
    music: { music: 'night', gain: 0.34 },
    duckDb: 6,
    ambienceDuckDb: 2,
    surface: 'wood',
    lufs: -16,
  },
} as const satisfies Readonly<Record<string, FilmBed>>;
export type FilmId = keyof typeof FILM_BEDS;

/** Wind gusts dropped over the city bed, seconds into the film. */
export const CITY_GUSTS: readonly number[] = [9, 23, 41];
