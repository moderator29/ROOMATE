/**
 * How loud everything sits, and how the mix behaves.
 *
 * `CLAUDE.md` section 8: tuning numbers live in content, never inside system
 * code. The client's sound bus reads this table and nothing else decides a
 * level, so the whole game can be re-balanced from one file without opening
 * a component.
 *
 * The levels are not arbitrary. ROOMATE's sounds come from three libraries
 * mastered to three different standards: the interface set peaks around
 * −15 dBFS, the recorded foley around −3.5 dBFS, and the beds sit at about
 * −23 dB mean. So a recorded door needs roughly a third of the gain an
 * interface click needs to land in the same place. These numbers are that
 * correction plus the mix the game wants, measured file by file.
 */

/** The names the game plays. One per file, or per set of takes. */
export const AUDIO_LEVELS = {
  /*
   * The interface. Short: since the founder's ruling of 9 December a button
   * answers the thumb with a buzz and no sound, so the clicks, the chimes
   * and the sheet whooshes are gone. What is left here either happens in the
   * game (a need running out, the hour turning, a day being graded) or is a
   * refusal, which a player must hear.
   */
  error: 0.55,
  success: 0.5,
  goal: 0.6,
  needLow: 0.4,
  emote: 0.5,
  hour: 0.34,
  dayGood: 0.55,
  daySoft: 0.5,
  applause: 0.45,
  confetti: 0.5,

  /*
   * Story mode's three accents (`docs/design/STORY-SOUND.md`, layer 5).
   * Low on purpose: they sit on top of the world's own bed, which keeps
   * playing underneath, and the score ducks for them on the existing
   * `AUDIO_DUCKING.accent` rather than them being turned up to be heard.
   *
   * `storyBeat` is the one a player hears most - four or five times a
   * journey, many journeys a day - so it is the quietest of the three.
   * `storyArrive` happens once per journey and is allowed to be the
   * biggest thing in the mix.
   */
  storyBeat: 0.3,
  storyNext: 0.26,
  storyArrive: 0.5,

  // --- Money. The one thing in the game a player is counting.
  coin: 0.55,
  coinsPour: 0.55,
  till: 0.6,
  notes: 0.5,
  shopBell: 0.45,

  // --- The flat's own objects, recorded. Hot sources, so low gains.
  doorOpen: 0.3,
  doorClose: 0.32,
  knock: 0.4,
  slideOpen: 0.26,
  slideClose: 0.26,
  drawerOpen: 0.3,
  drawerClose: 0.3,
  fridgeOpen: 0.3,
  fridgeClose: 0.32,
  bin: 0.26,
  bucket: 0.26,
  bed: 0.3,
  sit: 0.3,
  tapOn: 0.3,
  tapOff: 0.3,
  valve: 0.3,
  flush: 0.26,
  switchFlick: 0.4,
  latch: 0.4,
  lock: 0.36,
  blind: 0.36,
  pickUp: 0.5,
  putDown: 0.5,
  cloth: 0.4,
  glass: 0.4,
  pageTurn: 0.42,
  bookClose: 0.42,
  scrub: 0.4,
  zip: 0.4,
  drip: 0.36,
  splash: 0.4,
  doorbell: 0.4,
  /** A lift arriving at the floor: ours, synthesised (`make-sounds.ts`). */
  liftDing: 0.34,
  phoneRing: 0.4,
  phoneBuzz: 0.4,
  alarm: 0.4,
  typing: 0.36,

  // --- Footsteps. Under everything: they fire two or three times a second.
  stepWalk: 0.18,
  stepRun: 0.22,
  stepTileWalk: 0.16,
  stepTileRun: 0.2,
  stepRugWalk: 0.14,
  stepRugRun: 0.17,
  /* Barefoot pads (the default: raccoons go barefoot) and slippers. Ours. */
  stepBare: 0.3,
  stepSlipper: 0.24,

  // --- The beds. Noticed when they change, not while they play.
  toneRoom: 0.3,
  toneKitchen: 0.26,
  toneBathroom: 0.3,
  toneBalcony: 0.3,
  toneStreet: 0.34,
  toneMarket: 0.3,
  toneRain: 0.34,
  /* Rendered loud and low (`tools/audio/make-sounds.ts`): this sits it under the rain. */
  toneSnowHush: 0.03,
  toneVenue: 0.3,
  toneNight: 0.26,
  fridgeHum: 0.22,
  /* The home's devices, balanced again by distance in `DeviceAnimator`. */
  fanWhirr: 0.5,
  acBeep: 0.35,
  kettle: 0.3,
  waterRun: 0.26,
  tv: 0.26,

  // --- Music. The only thing a player listens to rather than hears.
  musicTitle: 0.5,
  musicPlay: 0.38,

  /*
   * --- The living background. Every one of these is ridden by its own
   * bed or scatter in the zone registry (`soundscape/zones.ts`) as well, so the level
   * here is the top of its range rather than where it usually sits.
   */
  toneCrickets: 0.3,
  toneBirdsong: 0.3,
  toneRainGlass: 0.34,
  tonePipes: 0.22,
  toneNextDoor: 0.26,
  toneVenueMusic: 0.3,
  clockTick: 0.3,
  creak: 0.3,
  pipeKnock: 0.3,
  neighbourTalk: 0.3,
  neighbourLaugh: 0.3,
  kettleClick: 0.3,
  carPass: 0.4,
  carDoor: 0.35,
  tramPass: 0.4,
  bird1: 0.35,
  bird2: 0.35,
  bird3: 0.35,
  dog1: 0.3,
  dog2: 0.3,
  windGust: 0.34,
  leaves: 0.3,
  works: 0.26,
  crate: 0.34,
  cart: 0.3,
  clatter: 0.3,
  bottle: 0.3,
  stallCall1: 0.34,
  stallCall2: 0.34,
  keys: 0.3,

  /*
   * --- The Mend. Its own bed instead of the flat's, the monitors in the
   * ward, and the chime that calls the next number in the waiting room.
   */
  toneWard: 0.3,
  monitorBeep: 0.16,
  callChime: 0.3,

  /*
   * --- Lane 29's library, 14 December (`docs/design/SOUND-CATALOGUE.md`).
   * Every new file peaks at -3.5 dBFS like the recorded foley, so these sit
   * beside the old levels of the same kind.
   *
   * Barefoot first: a pad is softer than a shoe, so the pads sit a shade
   * under `stepWalk` and the run lifts them (`runGain` in `STEPS`).
   */
  padBoard: 0.15,
  padRug: 0.13,
  padTile: 0.15,
  padStone: 0.16,
  padGrass: 0.2,
  // Crossings: a door is a door wherever it is, so these match `doorOpen`.
  glassDoorOpen: 0.3,
  glassDoorClose: 0.32,
  frontDoorKnob: 0.34,
  doorUnlock: 0.34,
  garageDoor: 0.28,
  liftDoorOpen: 0.26,
  liftDoorClose: 0.26,
  // Appliances: loops under the room, never over it.
  fanLoop: 0.16,
  fanOn: 0.26,
  fanOff: 0.26,
  acHum: 0.16,
  acOn: 0.24,
  acOff: 0.24,
  // Weather. Wind beds follow the engine's `wind` drive; thunder is a scatter.
  thunder: 0.5,
  thunderIndoor: 0.4,
  // Night beds per district (Market Row by the hour, the square by distance).
  toneRowNight: 0.32,
  toneSquareNight: 0.3,
  toneLarkhillNight: 0.3,
  toneOldLanesNight: 0.34,
  toneHillcrestNight: 0.3,
  toneTowerQuayNight: 0.3,
  toneLampsideNight: 0.32,
  toneGreenNight: 0.32,
  // Brand venues by category, and vehicle engine sets (Lane 29).
  toneRestaurantKitchen: 0.4,
  griddleSizzle: 0.24,
  wokFlame: 0.22,
  fryerBasket: 0.45,
  espressoMachine: 0.16,
  toneCafe: 0.3,
  toneSupermarket: 0.28,
  tonePharmacy: 0.38,
  toneBakery: 0.32,
  carIdle: 0.2,
  carDrive: 0.22,
  carPullAway: 0.35,
  bikeIdle: 0.25,
  bikeDrive: 0.14,
  bikePullAway: 0.3,
  bikePass: 0.4,
  busIdle: 0.28,
  busPullAway: 0.4,
  busPass: 0.38,
  // Story mode's district cues (D-S2): ours, on CC0 instrument samples.
  storyCueMarketRow: 0.42,
  storyCueLarkhill: 0.42,
  storyCueOldLanes: 0.42,
  storyCueHillcrest: 0.42,
  storyCueTowerQuay: 0.42,
  storyCueLampside: 0.42,
  storyCueTheGreen: 0.42,
  // The rest of the city, and getting into a car (Lane 29).
  toneWaves: 0.4,
  toneLapping: 0.55,
  gulls: 0.3,
  toneRunway: 0.3,
  toneRingRoad: 0.32,
  toneDrips: 0.36,
  carDoorOpen: 0.35,
  carStart: 0.26,
  carStop: 0.18,
  // Fairlight Square, ridden by distance (`SQUARE_TONE`).
  toneGarden: 0.42,
  toneFountain: 0.24,

  /*
   * --- The night's own layers (SOUND.md §5): the city a long way off, the
   * street lamps' buzz, a siren streets away. Ours, synthesised.
   */
  /*
   * --- Buildings that go up: the lift in its shaft, the escalators, the
   * atrium of a mall or a tower. Ours, synthesised.
   */
  /* --- Vehicles: one engine loop per kind of power, and a horn. Ours. */
  engineSmall: 0.3,
  engineCar: 0.32,
  engineDiesel: 0.34,
  bikeFreewheel: 0.22,
  hornCar: 0.4,

  /* --- The Tailway: trains, the Glide, stations, the bus, the ferry. Ours. */
  trainRun: 0.34,
  trainBrakes: 0.32,
  trainDoorChime: 0.3,
  trainWarning: 0.2,
  trainCabin: 0.3,
  glideWhirr: 0.28,
  boardFlap: 0.26,
  ticketPrint: 0.26,
  gatePaddle: 0.3,
  busKneel: 0.3,
  busBell: 0.28,
  ferryHorn: 0.4,
  /* --- The harbour and the river (sea lead, 16 December). Ours, synthesised. */
  hullCreak: 0.42,
  halyardTick: 0.22,
  toneRiver: 0.4,

  liftRide: 0.22,
  /** A world notice (rent due, a shop closing): ours, synthesised. */
  noticeChime: 0.34,
  escalatorHum: 0.2,
  toneAtrium: 0.3,

  toneNightCity: 0.34,
  /*
   * Wind in two strengths and people talking in three densities, indoors
   * and out: real CC0 recordings sourced by Lane 29 (Freesound, logged in
   * `ASSETS.csv`). The walla needs a human listen for words (SOUND.md §1.3).
   */
  windLight: 0.3,
  windStrong: 0.3,
  wallaOutSparse: 0.28,
  wallaOutBusy: 0.28,
  wallaOutPacked: 0.28,
  wallaInSparse: 0.26,
  wallaInBusy: 0.26,
  wallaInPacked: 0.26,
  lampHum: 0.1,
  sirenFar: 0.2,

  /*
   * --- The clubs' music, four stems each, written by us
   * (`tools/audio/club-stems.ts`). World sound: it comes from speakers.
   */
  clubDeepDrums: 0.42,
  clubDeepBass: 0.42,
  clubDeepChords: 0.34,
  clubDeepTop: 0.26,
  clubAirDrums: 0.34,
  clubAirBass: 0.34,
  clubAirChords: 0.3,
  clubAirTop: 0.24,
} as const satisfies Record<string, number>;

export type AudioLevelName = keyof typeof AUDIO_LEVELS;

/**
 * Random pitch spread per sound, as a fraction of its own rate.
 *
 * A sound with no entry plays at its recorded pitch. Anything that can fire
 * twice inside a second has some, so a run across the flat or a thumb on a
 * list never machine-guns. Footsteps also have three takes each, which does
 * more for the same effect than pitch alone.
 */
export const AUDIO_PITCH_SPREAD = {
  coin: 0.06,
  emote: 0.08,
  pickUp: 0.08,
  putDown: 0.08,
  cloth: 0.08,
  glass: 0.06,
  stepWalk: 0.08,
  stepRun: 0.1,
  stepTileWalk: 0.08,
  stepTileRun: 0.1,
  stepRugWalk: 0.08,
  stepRugRun: 0.1,
  stepBare: 0.1,
  stepSlipper: 0.1,
  typing: 0.06,
  scrub: 0.08,
  padBoard: 0.08,
  padRug: 0.08,
  padTile: 0.08,
  padStone: 0.08,
  padGrass: 0.1,
  thunder: 0.12,
  thunderIndoor: 0.12,
} as const satisfies Partial<Record<AudioLevelName, number>>;

/** The mixer's own behaviour. */
export const AUDIO_MIX = {
  /**
   * Default slider positions, for a player who has never opened Settings.
   * `sfx` is the world bus (SOUND.md §4): the key keeps its old name so a
   * saved setting carries over. Ambience and voices have their own buses.
   */
  defaults: { master: 1, music: 0.7, sfx: 0.9, ambience: 0.8, voice: 0 },
  /**
   * Seconds a music bed takes to fade in or out.
   *
   * Long, because music that cuts reads as a bug: the title bed has to be
   * gone by the time the flat is drawn, and the flat's bed has to arrive
   * without anybody noticing it start.
   */
  musicFadeSeconds: 1.6,
  /** Steps a second at walking pace, and at running pace. */
  walkCadence: 1.9,
  runCadence: 2.9,
  /**
   * How far the off foot sits from the leading one: a shade quieter and a
   * shade lower, so a pair of feet is a pair rather than one foot twice.
   */
  offFoot: { gain: 0.86, rate: 0.96 },
} as const;

/**
 * The places a story beat can put the ear in. The zone registry
 * (`soundscape/zones.ts`) maps each to a zone through `STORY_SCENE_ZONE`;
 * the beds and the life scattered over them live there now.
 */
export type AmbientScene = 'flat' | 'street' | 'market' | 'venue';
