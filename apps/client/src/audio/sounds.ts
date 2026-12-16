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
  toneSnowHush: { file: 'tone-snow-hush', channel: 'ambience', loop: true },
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

  /*
   * --- Lane 29's library (`docs/design/SOUND-CATALOGUE.md`), built by
   * `tools/audio/import-library.ts`. Barefoot pads by surface: three takes
   * each, cut from real walks.
   */
  padBoard: { file: takes('pad-board'), channel: 'sfx' },
  padRug: { file: takes('pad-rug'), channel: 'sfx' },
  padTile: { file: takes('pad-tile'), channel: 'sfx' },
  padStone: { file: takes('pad-stone'), channel: 'sfx' },
  padGrass: { file: takes('pad-grass'), channel: 'sfx' },
  // Crossings.
  glassDoorOpen: { file: 'glass-door-open', channel: 'sfx' },
  glassDoorClose: { file: 'glass-door-close', channel: 'sfx' },
  frontDoorKnob: { file: 'front-door-knob', channel: 'sfx' },
  doorUnlock: { file: 'door-unlock', channel: 'sfx' },
  garageDoor: { file: 'garage-door', channel: 'sfx' },
  liftDoorOpen: { file: 'lift-door-open', channel: 'sfx' },
  liftDoorClose: { file: 'lift-door-close', channel: 'sfx' },
  // Appliances.
  fanLoop: { file: 'fan-loop', channel: 'ambience', loop: true },
  fanOn: { file: 'fan-on', channel: 'sfx' },
  fanOff: { file: 'fan-off', channel: 'sfx' },
  acOn: { file: 'ac-on', channel: 'sfx' },
  acOff: { file: 'ac-off', channel: 'sfx' },
  // Weather.
  thunder: { file: 'thunder', channel: 'ambience' },
  thunderIndoor: { file: 'thunder-indoor', channel: 'ambience' },
  // Night beds per district.
  toneRowNight: { file: 'tone-row-night', channel: 'ambience', loop: true },
  toneSquareNight: { file: 'tone-square-night', channel: 'ambience', loop: true },
  toneLarkhillNight: { file: 'tone-larkhill-night', channel: 'ambience', loop: true },
  toneOldLanesNight: { file: 'tone-old-lanes-night', channel: 'ambience', loop: true },
  toneHillcrestNight: { file: 'tone-hillcrest-night', channel: 'ambience', loop: true },
  toneTowerQuayNight: { file: 'tone-tower-quay-night', channel: 'ambience', loop: true },
  toneLampsideNight: { file: 'tone-lampside-night', channel: 'ambience', loop: true },
  toneGreenNight: { file: 'tone-green-night', channel: 'ambience', loop: true },
  // Brand venues by category, and vehicle engine sets.
  toneRestaurantKitchen: { file: 'tone-restaurant-kitchen', channel: 'ambience', loop: true },
  griddleSizzle: { file: 'griddle-sizzle', channel: 'ambience', loop: true },
  wokFlame: { file: 'wok-flame', channel: 'ambience', loop: true },
  fryerBasket: { file: 'fryer-basket', channel: 'sfx' },
  espressoMachine: { file: 'espresso-machine', channel: 'ambience', loop: true },
  toneCafe: { file: 'tone-cafe', channel: 'ambience', loop: true },
  toneSupermarket: { file: 'tone-supermarket', channel: 'ambience', loop: true },
  tonePharmacy: { file: 'tone-pharmacy', channel: 'ambience', loop: true },
  toneBakery: { file: 'tone-bakery', channel: 'ambience', loop: true },
  carIdle: { file: 'car-idle', channel: 'sfx', loop: true },
  carDrive: { file: 'car-drive', channel: 'sfx', loop: true },
  carPullAway: { file: 'car-pull-away', channel: 'sfx' },
  bikeIdle: { file: 'bike-idle', channel: 'sfx', loop: true },
  bikeDrive: { file: 'bike-drive', channel: 'sfx', loop: true },
  bikePullAway: { file: 'bike-pull-away', channel: 'sfx' },
  bikePass: { file: 'bike-pass', channel: 'sfx' },
  busIdle: { file: 'bus-idle', channel: 'sfx', loop: true },
  busPullAway: { file: 'bus-pull-away', channel: 'sfx' },
  busPass: { file: 'bus-pass', channel: 'sfx' },
  // Story mode's district cues (D-S2).
  storyCueMarketRow: { file: 'story-cue-market-row', channel: 'music', loop: true },
  storyCueLarkhill: { file: 'story-cue-larkhill', channel: 'music', loop: true },
  storyCueOldLanes: { file: 'story-cue-old-lanes', channel: 'music', loop: true },
  storyCueHillcrest: { file: 'story-cue-hillcrest', channel: 'music', loop: true },
  storyCueTowerQuay: { file: 'story-cue-tower-quay', channel: 'music', loop: true },
  storyCueLampside: { file: 'story-cue-lampside', channel: 'music', loop: true },
  storyCueTheGreen: { file: 'story-cue-the-green', channel: 'music', loop: true },
  // Fairlight Square.
  toneGarden: { file: 'tone-garden', channel: 'ambience', loop: true },
  toneFountain: { file: 'tone-fountain', channel: 'ambience', loop: true },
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
  hullCreak: { file: 'hull-creak', channel: 'ambience', loop: true },
  halyardTick: { file: 'halyard-tick', channel: 'ambience' },
  toneRiver: { file: 'tone-river', channel: 'ambience', loop: true },
  liftRide: { file: 'lift-ride', channel: 'sfx' },
  noticeChime: { file: 'notice-chime', channel: 'sfx' },
  escalatorHum: { file: 'escalator-hum', channel: 'sfx', loop: true },
  toneAtrium: { file: 'tone-atrium', channel: 'ambience', loop: true },
  toneNightCity: { file: 'tone-night-city', channel: 'ambience', loop: true },
  windLight: { file: 'wind-light', channel: 'ambience', loop: true },
  windStrong: { file: 'wind-strong', channel: 'ambience', loop: true },
  // The rest of the city, and getting into a car.
  toneWaves: { file: 'tone-waves', channel: 'ambience', loop: true },
  toneLapping: { file: 'tone-lapping', channel: 'ambience', loop: true },
  gulls: { file: 'gulls', channel: 'ambience' },
  toneRunway: { file: 'tone-runway', channel: 'ambience', loop: true },
  toneRingRoad: { file: 'tone-ring-road', channel: 'ambience', loop: true },
  toneDrips: { file: 'tone-drips', channel: 'ambience', loop: true },
  carDoorOpen: { file: 'car-door-open', channel: 'sfx' },
  carStart: { file: 'car-start', channel: 'sfx' },
  carStop: { file: 'car-stop', channel: 'sfx' },
  // Crowd walla by density.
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
