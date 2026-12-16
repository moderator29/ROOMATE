/**
 * The mix: buses, distance classes, voice caps, occlusion, ducking and the
 * engine's own clock. `docs/design/SOUND.md` sections 4, 8, 9 and 11.
 *
 * Every number the sound engine works to lives here, so the city can be
 * re-balanced from one file without opening a system. The client's
 * `audio/engine/` reads these and decides nothing of its own.
 */

import type { AudioLevelName } from '../audio.js';
import type { WeatherId } from '../city/crowd.js';

/**
 * The buses. Every voice the engine plays lands on exactly one of them, and
 * each has its own slider. `ui` exists so that "is this a control?" has an
 * answer a test can check: it holds no sounds, by rule (SOUND.md §1.2).
 */
export type SoundBus = 'music' | 'ambience' | 'world' | 'voice' | 'ui';

export const SOUND_BUSES: readonly SoundBus[] = ['music', 'ambience', 'world', 'voice', 'ui'];

/** The emitter classes a lane picks from instead of tuning curves (SOUND.md §9). */
export type EmitterClass = 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'area';

export interface EmitterClassDef {
  /** Metres inside which the sound is at full level. */
  readonly ref: number;
  /** Metres past which it is silent. For `area`, measured from the box's edge. */
  readonly max: number;
  readonly rolloff: number;
  /** How much it matters when voices are short: higher wins. */
  readonly priority: number;
}

export const EMITTER_CLASSES: Readonly<Record<EmitterClass, EmitterClassDef>> = {
  tiny: { ref: 0.8, max: 10, rolloff: 1.2, priority: 2 },
  small: { ref: 1.5, max: 16, rolloff: 1, priority: 3 },
  medium: { ref: 2.5, max: 28, rolloff: 1, priority: 4 },
  large: { ref: 5, max: 70, rolloff: 0.9, priority: 5 },
  huge: { ref: 20, max: 600, rolloff: 0.7, priority: 6 },
  area: { ref: 1, max: 20, rolloff: 1, priority: 4 },
};

/** The device tiers the caps are set for. */
export type SoundTier = 'phone' | 'tablet' | 'desktop';

/**
 * How many voices may sound at once. A voice is one playing source; an
 * emitter without one is virtual and costs a few multiplications.
 */
export const VOICE_CAPS = {
  total: { phone: 20, tablet: 28, desktop: 40 },
  /** Inside the total. Beds allow for a cross-fade between two places. */
  beds: 8,
  music: 2,
  world: 24,
  voice: 3,
} as const satisfies {
  readonly total: Readonly<Record<SoundTier, number>>;
  readonly beds: number;
  readonly music: number;
  readonly world: number;
  readonly voice: number;
};

/** Decoded audio held at once, in megabytes, before the oldest idle buffer goes. */
export const DECODED_AUDIO_MB: Readonly<Record<SoundTier, number>> = {
  phone: 32,
  tablet: 48,
  desktop: 96,
};

/**
 * Occlusion without ray casts (SOUND.md §8). A sound from another zone is
 * heard through a wall at that zone's insulation, low-passed; a portal near
 * the listener opens it up.
 */
export const OCCLUSION = {
  wall: { gain: 1, lowpassHz: 700 },
  closedDoor: { gain: 0.3, lowpassHz: 1_000 },
  window: { gain: 0.45, lowpassHz: 1_800 },
  openDoor: { gain: 0.8, lowpassHz: 6_000 },
  /** Metres over which a portal opens up as the listener nears it. */
  portalReach: 4,
  /** The filter's setting when nothing is in the way. */
  openHz: 20_000,
} as const;

export type SoundPortalKind = 'closedDoor' | 'window' | 'openDoor';

/**
 * Ducking, as gains reached with AudioParam ramps (never timers). Values are
 * the bus gain while ducked; 1 means "not touched". SOUND.md §4.
 */
export interface DuckDef {
  readonly music: number;
  readonly ambience: number;
  readonly world: number;
  /** Seconds to reach the ducked level, and to come back. */
  readonly attack: number;
  readonly release: number;
}

export const AUDIO_DUCKING = {
  /** A flatmate's voice note or live voice: −8, −5 and −3 dB. */
  voice: { music: 0.4, ambience: 0.56, world: 0.71, attack: 0.08, release: 0.6 },
  /** Coins, a goal, a day grade, a story accent: the music only. */
  accent: { music: 0.45, ambience: 1, world: 1, attack: 0.04, release: 0.42 },
  /** An announcement chime in the player's zone: −4 dB under it. */
  announce: { music: 0.63, ambience: 0.63, world: 1, attack: 0.12, release: 0.9 },
} as const satisfies Readonly<Record<string, DuckDef>>;

export type DuckKind = keyof typeof AUDIO_DUCKING;

/** The sounds that duck the music for an accent. Nothing else does. */
export const ACCENT_SOUNDS: readonly AudioLevelName[] = [
  'coin',
  'coinsPour',
  'goal',
  'dayGood',
  'daySoft',
  'storyBeat',
  'storyNext',
  'storyArrive',
];

/** The engine's own clock and its fades, in seconds. SOUND.md §9 and §11. */
export const SOUND_ENGINE = {
  /** Scoring, occlusion and the zone blend run this many times a second. */
  scoreHz: 5,
  /** Scattered life and the time layers are looked at this often. */
  scatterEverySeconds: 1,
  /** Emitters this far past their class's `max` are not even scored. */
  cullMargin: 5,
  /** A loop that gets a voice back fades in over this. */
  voiceFadeIn: 0.15,
  /** A voice taken by a louder one-shot fades out over this. */
  stealFade: 0.06,
  /** A loop that stops never cuts: it fades out over at least this. */
  loopStopFade: 0.12,
  /** The shortest crossing between two zones' beds. */
  minCrossing: 0.6,
  /** Time constant for a bed's gain following its target (hour, crowd, rain). */
  bedFollow: 0.8,
  /** How far a bed's first fade-in takes, so a new hour's layer arrives. */
  bedFadeIn: 1.6,
  /** A sixtieth of a decibel scale: below this a bed counts as silent. */
  silent: 0.001,
  /** A voice that already plays keeps it unless a rival beats it by this much. */
  keepBias: 1.15,
  /** Where the ear is: the raccoon's head, in metres off the floor. */
  listenerHeight: 0.85,
  /** Sim hours over which a time layer fades in at its start and out at its end. */
  layerFadeHours: 0.5,
  /** How far ahead pulses (monitor beeps, chimes) are scheduled, seconds. */
  pulseLookahead: 0.3,
} as const;

/**
 * Today's weather, as the sound engine hears it, until Lane 2's `WeatherNow`
 * lands (WEATHER.md §6). Rain is 0 to 1; wind is metres a second.
 */
export const WEATHER_AUDIO = {
  rain: { bright: 0, overcast: 0.12, rain: 0.8, sleet: 0.55 },
  /** Snow falling, 0 to 1: the hush under sleet's rain (16 December). */
  snow: { bright: 0, overcast: 0, rain: 0, sleet: 1 },
  windMps: { bright: 2, overcast: 5, rain: 7, sleet: 6 },
  /** Rain heavier than this makes a place "wet" for the layers that care. */
  wetAbove: 0.3,
  /** A city asleep under the same rain is quieter: this takes a fifth off. */
  nightRain: 0.8,
  nightHours: [22, 6] as const,
  /** Wind below this is still air; above `windFullMps` it is a gale. */
  windCalmMps: 2,
  windFullMps: 12,
  /** Metres a second over which a wind bed fades in and out at its band's edges. */
  windBandFadeMps: 2,
} as const satisfies {
  readonly rain: Readonly<Record<WeatherId, number>>;
  readonly snow: Readonly<Record<WeatherId, number>>;
  readonly windMps: Readonly<Record<WeatherId, number>>;
  readonly wetAbove: number;
  readonly nightRain: number;
  readonly nightHours: readonly [number, number];
  readonly windCalmMps: number;
  readonly windFullMps: number;
  readonly windBandFadeMps: number;
};

/**
 * Walla and footsteps follow the people actually near the ear (founder,
 * 14 December: "make it organized neat street"). A neat street with a few
 * people sounds calm; only a street this full sounds busy.
 */
export const CROWD_HEARING = {
  /** Metres around the ear in which people are counted. */
  radius: 25,
  /** This many people within the radius is a full street. */
  busyCount: 20,
  /** How often the count is taken, per second. */
  countHz: 2,
  /** Share of a busy street over which one walla density fades into the next. */
  bandFade: 0.1,
} as const;

/**
 * The street bed's floor. A city at four in the morning is not silent: it
 * is a long way off and still there, and a bed that fades to nothing reads
 * as the sound breaking rather than the hour being quiet.
 */
export const STREET_QUIET = 0.3;
