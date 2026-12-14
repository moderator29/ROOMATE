/**
 * The sound set: what each name plays, and on which channel.
 *
 * Every file is a real recording from one of three cleared libraries, all
 * logged in `ASSETS.csv` and built by `tools/audio/import-sounds.ts`:
 *
 * - **SFX Kit** by Wyzowl (CC0) — the interface, money and handling foley.
 * - **Oculus Audio Pack 01** by Oculus VR, LLC (CC BY 4.0, credited in
 *   `CREDITS.md`) — doors, drawers, plumbing, footsteps and the beds.
 * - **foley** by Constructive (CC0) — the two music beds, the night bed and
 *   the murmur behind the television.
 *
 * Levels and pitch spread are tuning, so they come from `@roomate/content`
 * (`AUDIO_LEVELS`, `AUDIO_PITCH_SPREAD`) rather than living here. This file
 * only says which file, which channel, and which sounds have several takes.
 */

import { AUDIO_LEVELS, AUDIO_PITCH_SPREAD, type AudioLevelName } from '@roomate/content';

/**
 * Every sound the game can ask for.
 *
 * It is the tuning table's own key set: a sound with no level cannot be
 * mixed, and a level with no sound is dead tuning, so one list is both.
 */
export type SoundId = AudioLevelName;

export interface SoundDef {
  /** The file, or the several takes of it, under `public/assets/audio`. */
  readonly takes: readonly [string, ...string[]];
  readonly volume: number;
  readonly loop?: true;
  /**
   * Music rides the music slider; effects ride the effects slider. Ambience
   * is the flat's own quiet: it rides the music slider too, because it is
   * part of the bed rather than part of the feedback, but it is never ducked
   * — a room tone that dipped on every footstep would pump.
   */
  readonly channel: 'music' | 'ambience' | 'sfx';
  /** Random pitch spread, so a repeated sound never machine-guns. */
  readonly pitchSpread?: number;
}

const BASE = '/assets/audio';

/** One file. */
function one(name: string): readonly [string, ...string[]] {
  return [`${BASE}/${name}.mp3`];
}

/** Three takes of the same thing, picked between at random. */
function takes(name: string): readonly [string, ...string[]] {
  return [`${BASE}/${name}-1.mp3`, `${BASE}/${name}-2.mp3`, `${BASE}/${name}-3.mp3`];
}

type Shape = {
  readonly file: string | readonly [string, ...string[]];
  readonly channel: SoundDef['channel'];
  readonly loop?: true;
};

/** Which file and channel each name uses. The level comes from content. */
const SHAPES: Readonly<Record<SoundId, Shape>> = {
  // --- The interface: what is left of it once the buttons went quiet.
  error: { file: 'error', channel: 'sfx' },
  success: { file: 'success', channel: 'sfx' },
  goal: { file: 'goal', channel: 'sfx' },
  needLow: { file: 'need-low', channel: 'sfx' },
  emote: { file: 'emote', channel: 'sfx' },
  hour: { file: 'hour', channel: 'sfx' },
  dayGood: { file: 'day-good', channel: 'sfx' },
  daySoft: { file: 'day-soft', channel: 'sfx' },
  applause: { file: 'applause', channel: 'sfx' },
  confetti: { file: 'confetti', channel: 'sfx' },

  // --- Story mode's accents. The skip tap is silent: it is a control.
  storyBeat: { file: 'story-beat', channel: 'sfx' },
  storyNext: { file: 'story-next', channel: 'sfx' },
  storyArrive: { file: 'story-arrive', channel: 'sfx' },

  // --- Money.
  coin: { file: 'coin', channel: 'sfx' },
  coinsPour: { file: 'coins-pour', channel: 'sfx' },
  till: { file: 'till', channel: 'sfx' },
  notes: { file: 'notes', channel: 'sfx' },
  shopBell: { file: 'shop-bell', channel: 'sfx' },

  // --- The flat's objects.
  doorOpen: { file: 'door-open', channel: 'sfx' },
  doorClose: { file: 'door-close', channel: 'sfx' },
  knock: { file: 'knock', channel: 'sfx' },
  slideOpen: { file: 'slide-open', channel: 'sfx' },
  slideClose: { file: 'slide-close', channel: 'sfx' },
  drawerOpen: { file: 'drawer-open', channel: 'sfx' },
  drawerClose: { file: 'drawer-close', channel: 'sfx' },
  fridgeOpen: { file: 'fridge-open', channel: 'sfx' },
  fridgeClose: { file: 'fridge-close', channel: 'sfx' },
  bin: { file: 'bin', channel: 'sfx' },
  bucket: { file: 'bucket', channel: 'sfx' },
  bed: { file: 'bed', channel: 'sfx' },
  sit: { file: 'sit', channel: 'sfx' },
  tapOn: { file: 'tap-on', channel: 'sfx' },
  tapOff: { file: 'tap-off', channel: 'sfx' },
  valve: { file: 'valve', channel: 'sfx' },
  flush: { file: 'flush', channel: 'sfx' },
  switchFlick: { file: 'switch', channel: 'sfx' },
  latch: { file: 'latch', channel: 'sfx' },
  lock: { file: 'lock', channel: 'sfx' },
  blind: { file: 'blind', channel: 'sfx' },
  pickUp: { file: 'pick-up', channel: 'sfx' },
  putDown: { file: 'put-down', channel: 'sfx' },
  cloth: { file: 'cloth', channel: 'sfx' },
  glass: { file: 'glass', channel: 'sfx' },
  pageTurn: { file: 'page-turn', channel: 'sfx' },
  bookClose: { file: 'book-close', channel: 'sfx' },
  scrub: { file: 'scrub', channel: 'sfx' },
  zip: { file: 'zip', channel: 'sfx' },
  drip: { file: 'drip', channel: 'sfx' },
  splash: { file: 'splash', channel: 'sfx' },
  doorbell: { file: 'doorbell', channel: 'sfx' },
  liftDing: { file: 'lift-ding', channel: 'sfx' },
  phoneRing: { file: 'phone-ring', channel: 'sfx' },
  phoneBuzz: { file: 'phone-buzz', channel: 'sfx' },
  alarm: { file: 'alarm', channel: 'sfx' },
  typing: { file: 'typing', channel: 'sfx' },

  // --- Footsteps: three takes of each foot on each floor.
  stepWalk: { file: takes('step-walk'), channel: 'sfx' },
  stepRun: { file: takes('step-run'), channel: 'sfx' },
  stepTileWalk: { file: takes('step-tile-walk'), channel: 'sfx' },
  stepTileRun: { file: takes('step-tile-run'), channel: 'sfx' },
  stepRugWalk: { file: takes('step-rug-walk'), channel: 'sfx' },
  stepRugRun: { file: takes('step-rug-run'), channel: 'sfx' },
  stepBare: { file: takes('step-bare'), channel: 'sfx' },
  stepSlipper: { file: takes('step-slipper'), channel: 'sfx' },

  // --- The beds the flat and the street cross-fade between.
  toneRoom: { file: 'tone-room', channel: 'ambience', loop: true },
  toneKitchen: { file: 'tone-kitchen', channel: 'ambience', loop: true },
  toneBathroom: { file: 'tone-bathroom', channel: 'ambience', loop: true },
  toneBalcony: { file: 'tone-balcony', channel: 'ambience', loop: true },
  toneStreet: { file: 'tone-street', channel: 'ambience', loop: true },
  toneMarket: { file: 'tone-market', channel: 'ambience', loop: true },
  toneRain: { file: 'tone-rain', channel: 'ambience', loop: true },
  toneVenue: { file: 'tone-venue', channel: 'ambience', loop: true },
  toneNight: { file: 'tone-night', channel: 'ambience', loop: true },
  fridgeHum: { file: 'fridge-hum', channel: 'ambience', loop: true },
  /* The home's devices: `audio/DeviceSounds.tsx` places and balances them. */
  /* The fridge bed is a recorded fan loop; a fan in the room is the same motor, heard as itself. */
  fanWhirr: { file: 'fridge-hum', channel: 'ambience', loop: true },
  acHum: { file: 'ac-hum', channel: 'ambience', loop: true },
  acBeep: { file: 'ac-beep', channel: 'sfx' },
  kettle: { file: 'kettle', channel: 'ambience', loop: true },
  waterRun: { file: 'water-run', channel: 'ambience', loop: true },
  tv: { file: 'tv', channel: 'ambience', loop: true },

  // --- Music.
  musicTitle: { file: 'music-title', channel: 'music', loop: true },
  musicPlay: { file: 'music-play', channel: 'music', loop: true },

  // --- The living background: more beds, and the life scattered over them.
  toneCrickets: { file: 'tone-crickets', channel: 'ambience', loop: true },
  toneBirdsong: { file: 'tone-birdsong', channel: 'ambience', loop: true },
  toneRainGlass: { file: 'tone-rain-glass', channel: 'ambience', loop: true },
  tonePipes: { file: 'tone-pipes', channel: 'ambience', loop: true },
  toneNextDoor: { file: 'tone-next-door', channel: 'ambience', loop: true },
  toneVenueMusic: { file: 'tone-venue-music', channel: 'ambience', loop: true },
  clockTick: { file: 'clock-tick', channel: 'ambience' },
  creak: { file: 'creak', channel: 'ambience' },
  pipeKnock: { file: 'pipe-knock', channel: 'ambience' },
  neighbourTalk: { file: 'neighbour-talk', channel: 'ambience' },
  neighbourLaugh: { file: 'neighbour-laugh', channel: 'ambience' },
  kettleClick: { file: 'kettle-click', channel: 'ambience' },
  carPass: { file: 'car-pass', channel: 'ambience' },
  carDoor: { file: 'car-door', channel: 'ambience' },
  tramPass: { file: 'tram-pass', channel: 'ambience' },
  bird1: { file: 'bird-1', channel: 'ambience' },
  bird2: { file: 'bird-2', channel: 'ambience' },
  bird3: { file: 'bird-3', channel: 'ambience' },
  dog1: { file: 'dog-1', channel: 'ambience' },
  dog2: { file: 'dog-2', channel: 'ambience' },
  windGust: { file: 'wind-gust', channel: 'ambience' },
  leaves: { file: 'leaves', channel: 'ambience' },
  works: { file: 'works', channel: 'ambience' },
  crate: { file: 'crate', channel: 'ambience' },
  cart: { file: 'cart', channel: 'ambience' },
  clatter: { file: 'clatter', channel: 'ambience' },
  bottle: { file: 'bottle', channel: 'ambience' },
  stallCall1: { file: 'stall-call-1', channel: 'ambience' },
  stallCall2: { file: 'stall-call-2', channel: 'ambience' },
  keys: { file: 'keys', channel: 'ambience' },

  // --- The Mend: synthesised in `tools/audio/make-sounds.ts`, ours.
  toneWard: { file: 'tone-ward', channel: 'ambience', loop: true },
  monitorBeep: { file: 'monitor-beep', channel: 'ambience' },
  callChime: { file: 'call-chime', channel: 'ambience' },

  // --- The night's own layers, and the clubs' stems: ours, synthesised.
  engineSmall: { file: 'engine-small', channel: 'sfx', loop: true },
  engineCar: { file: 'engine-car', channel: 'sfx', loop: true },
  engineDiesel: { file: 'engine-diesel', channel: 'sfx', loop: true },
  bikeFreewheel: { file: 'bike-freewheel', channel: 'sfx', loop: true },
  hornCar: { file: 'horn-car', channel: 'sfx' },
  trainRun: { file: 'train-run', channel: 'sfx', loop: true },
  trainBrakes: { file: 'train-brakes', channel: 'sfx' },
  trainDoorChime: { file: 'train-door-chime', channel: 'sfx' },
  trainWarning: { file: 'train-warning', channel: 'sfx' },
  trainCabin: { file: 'train-cabin', channel: 'ambience', loop: true },
  glideWhirr: { file: 'glide-whirr', channel: 'sfx', loop: true },
  boardFlap: { file: 'board-flap', channel: 'sfx' },
  ticketPrint: { file: 'ticket-print', channel: 'sfx' },
  gatePaddle: { file: 'gate-paddle', channel: 'sfx' },
  busKneel: { file: 'bus-kneel', channel: 'sfx' },
  busBell: { file: 'bus-bell', channel: 'sfx' },
  ferryHorn: { file: 'ferry-horn', channel: 'sfx' },
  liftRide: { file: 'lift-ride', channel: 'sfx' },
  noticeChime: { file: 'notice-chime', channel: 'sfx' },
  escalatorHum: { file: 'escalator-hum', channel: 'sfx', loop: true },
  toneAtrium: { file: 'tone-atrium', channel: 'ambience', loop: true },
  toneNightCity: { file: 'tone-night-city', channel: 'ambience', loop: true },
  windLight: { file: 'wind-light', channel: 'ambience', loop: true },
  windStrong: { file: 'wind-strong', channel: 'ambience', loop: true },
  wallaOutSparse: { file: 'walla-out-sparse', channel: 'ambience', loop: true },
  wallaOutBusy: { file: 'walla-out-busy', channel: 'ambience', loop: true },
  wallaOutPacked: { file: 'walla-out-packed', channel: 'ambience', loop: true },
  wallaInSparse: { file: 'walla-in-sparse', channel: 'ambience', loop: true },
  wallaInBusy: { file: 'walla-in-busy', channel: 'ambience', loop: true },
  wallaInPacked: { file: 'walla-in-packed', channel: 'ambience', loop: true },
  lampHum: { file: 'lamp-hum', channel: 'ambience', loop: true },
  sirenFar: { file: 'siren-far', channel: 'ambience' },
  clubDeepDrums: { file: 'club-deep-drums', channel: 'sfx', loop: true },
  clubDeepBass: { file: 'club-deep-bass', channel: 'sfx', loop: true },
  clubDeepChords: { file: 'club-deep-chords', channel: 'sfx', loop: true },
  clubDeepTop: { file: 'club-deep-top', channel: 'sfx', loop: true },
  clubAirDrums: { file: 'club-air-drums', channel: 'sfx', loop: true },
  clubAirBass: { file: 'club-air-bass', channel: 'sfx', loop: true },
  clubAirChords: { file: 'club-air-chords', channel: 'sfx', loop: true },
  clubAirTop: { file: 'club-air-top', channel: 'sfx', loop: true },
};

function define(id: SoundId): SoundDef {
  const shape = SHAPES[id];
  const spread = AUDIO_PITCH_SPREAD[id as keyof typeof AUDIO_PITCH_SPREAD];
  return {
    takes: typeof shape.file === 'string' ? one(shape.file) : shape.file,
    volume: AUDIO_LEVELS[id],
    channel: shape.channel,
    ...(shape.loop === true ? { loop: true as const } : {}),
    ...(spread === undefined ? {} : { pitchSpread: spread }),
  };
}

export const SOUND_IDS: readonly SoundId[] = Object.keys(SHAPES) as SoundId[];

export const SOUNDS: Readonly<Record<SoundId, SoundDef>> = Object.fromEntries(
  SOUND_IDS.map((id) => [id, define(id)]),
) as Record<SoundId, SoundDef>;
