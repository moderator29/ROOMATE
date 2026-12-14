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
   * `duckTo` / `duckMs` rather than them being turned up to be heard.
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

  // --- The beds. Noticed when they change, not while they play.
  toneRoom: 0.3,
  toneKitchen: 0.26,
  toneBathroom: 0.3,
  toneBalcony: 0.3,
  toneStreet: 0.34,
  toneMarket: 0.3,
  toneRain: 0.34,
  toneVenue: 0.3,
  toneNight: 0.26,
  fridgeHum: 0.22,
  kettle: 0.3,
  waterRun: 0.26,
  tv: 0.26,

  // --- Music. The only thing a player listens to rather than hears.
  musicTitle: 0.5,
  musicPlay: 0.38,

  /*
   * --- The living background. Every one of these is ridden by its own
   * entry in `AMBIENT_SCATTERS` or `AMBIENT_BEDS` as well, so the level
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
   * under `stepWalk` and the run lifts them (`BAREFOOT_RUN`).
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
  liftDing: 0.28,
  // Appliances: loops under the room, never over it.
  fanLoop: 0.16,
  fanOn: 0.26,
  fanOff: 0.26,
  acHum: 0.16,
  acOn: 0.24,
  acOff: 0.24,
  // Weather. The beds are ridden by `WIND_BED`; thunder is a scatter.
  windLight: 0.3,
  windStrong: 0.42,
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
  // Crowd walla by density (`WALLA_TIERS`): under the place, never over it.
  wallaOutSparse: 0.22,
  wallaOutBusy: 0.26,
  wallaOutPacked: 0.28,
  wallaInSparse: 0.22,
  wallaInBusy: 0.24,
  wallaInPacked: 0.26,
  // Fairlight Square, ridden by distance (`SQUARE_TONE`).
  toneGarden: 0.42,
  toneFountain: 0.24,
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
  /** How far the music drops while an effect plays, and for how long. */
  duckTo: 0.45,
  duckMs: 420,
  /** Default slider positions, for a player who has never opened Settings. */
  defaults: { master: 1, music: 0.7, sfx: 0.9 },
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
 * The living background: what is scattered over the beds, where and when.
 *
 * The founder's instruction of 9 December: *"Game sound, different kind of
 * sound, on the background of the game background sound, different kind of
 * sound."* A bed on its own gives itself away inside a minute — the ear
 * finds the loop. What stops it being a loop is the life over the top: a
 * bird, a dog two streets away, a car going by, a crate landing on a stall,
 * a floorboard, the neighbours laughing through the wall. Each one arrives
 * at a random moment, at a random gain and a random pitch, so the same
 * fourteen seconds of bed never sound the same way twice.
 *
 * This is the data for it. One entry per sound: where it belongs, the hours
 * it happens in, how long to wait between two of them, and how far its gain
 * and pitch may wander. The client's `ambientLife.ts` does the choosing and
 * is tested against this table; nothing here knows what a speaker is.
 */

/** The places with a background of their own. */
export type AmbientScene = 'flat' | 'street' | 'market' | 'venue';

export interface AmbientScatter {
  /** The sound's name in the client's sound set. */
  readonly sound: string;
  readonly scene: AmbientScene;
  /**
   * The hours it may happen in, as [from, to) on a 24-hour clock. A window
   * that wraps midnight is written with `from` greater than `to`.
   */
  readonly hours: readonly [number, number];
  /** Seconds between two of these: the shortest and the longest wait. */
  readonly gap: readonly [number, number];
  /** How loud, as a multiplier on the sound's own level: lowest, highest. */
  readonly gain: readonly [number, number];
  /** How far the pitch may wander, as a multiplier: lowest, highest. */
  readonly rate: readonly [number, number];
  /** Only when it is raining, or only when it is not. */
  readonly weather?: 'wet' | 'dry';
}

/**
 * Everything that happens in the background, in one list.
 *
 * Read it as a timetable. The flat is quiet and intimate, so its events are
 * close and far apart; the market is busy, so its events are quick and
 * overlapping. Nothing in here is ever loud: the largest gain is a half,
 * because all of it sits under the game rather than in front of it.
 */
export const AMBIENT_SCATTERS: readonly AmbientScatter[] = [
  // --- The flat. Somebody else's building, heard through it.
  {
    sound: 'clockTick',
    scene: 'flat',
    hours: [0, 24],
    gap: [18, 40],
    gain: [0.2, 0.4],
    rate: [0.94, 1.06],
  },
  {
    sound: 'creak',
    scene: 'flat',
    hours: [0, 24],
    gap: [25, 70],
    gain: [0.15, 0.35],
    rate: [0.9, 1.1],
  },
  {
    sound: 'pipeKnock',
    scene: 'flat',
    hours: [0, 24],
    gap: [40, 120],
    gain: [0.15, 0.3],
    rate: [0.9, 1.1],
  },
  {
    sound: 'drip',
    scene: 'flat',
    hours: [0, 24],
    gap: [30, 90],
    gain: [0.1, 0.25],
    rate: [0.92, 1.12],
  },
  // The neighbours keep ordinary hours, and are never understandable.
  {
    sound: 'neighbourTalk',
    scene: 'flat',
    hours: [8, 23],
    gap: [45, 140],
    gain: [0.12, 0.3],
    rate: [0.9, 1.05],
  },
  {
    sound: 'neighbourLaugh',
    scene: 'flat',
    hours: [11, 24],
    gap: [60, 180],
    gain: [0.12, 0.28],
    rate: [0.92, 1.08],
  },
  {
    sound: 'kettleClick',
    scene: 'flat',
    hours: [6, 11],
    gap: [50, 150],
    gain: [0.15, 0.3],
    rate: [0.95, 1.05],
  },
  // Through the window: the street the flat is above.
  {
    sound: 'thunderIndoor',
    scene: 'flat',
    hours: [0, 24],
    gap: [80, 240],
    gain: [0.25, 0.5],
    rate: [0.85, 1.05],
    weather: 'wet',
  },
  {
    sound: 'carPass',
    scene: 'flat',
    hours: [6, 23],
    gap: [25, 80],
    gain: [0.08, 0.2],
    rate: [0.92, 1.08],
  },
  {
    sound: 'dog1',
    scene: 'flat',
    hours: [20, 6],
    gap: [60, 200],
    gain: [0.08, 0.18],
    rate: [0.9, 1.1],
  },

  // --- The street.
  {
    sound: 'carPass',
    scene: 'street',
    hours: [0, 24],
    gap: [9, 26],
    gain: [0.2, 0.5],
    rate: [0.9, 1.1],
  },
  {
    sound: 'carDoor',
    scene: 'street',
    hours: [7, 22],
    gap: [30, 90],
    gain: [0.15, 0.35],
    rate: [0.92, 1.08],
  },
  {
    sound: 'tramPass',
    scene: 'street',
    hours: [5, 24],
    gap: [50, 160],
    gain: [0.15, 0.4],
    rate: [0.95, 1.05],
  },
  {
    sound: 'bird1',
    scene: 'street',
    hours: [5, 19],
    gap: [14, 40],
    gain: [0.12, 0.3],
    rate: [0.9, 1.12],
  },
  {
    sound: 'bird2',
    scene: 'street',
    hours: [5, 19],
    gap: [16, 45],
    gain: [0.12, 0.3],
    rate: [0.9, 1.12],
  },
  {
    sound: 'bird3',
    scene: 'street',
    hours: [5, 19],
    gap: [18, 50],
    gain: [0.12, 0.3],
    rate: [0.9, 1.12],
  },
  {
    sound: 'dog1',
    scene: 'street',
    hours: [0, 24],
    gap: [40, 140],
    gain: [0.12, 0.3],
    rate: [0.9, 1.1],
  },
  {
    sound: 'dog2',
    scene: 'street',
    hours: [0, 24],
    gap: [50, 160],
    gain: [0.12, 0.3],
    rate: [0.9, 1.1],
  },
  {
    sound: 'windGust',
    scene: 'street',
    hours: [0, 24],
    gap: [30, 90],
    gain: [0.12, 0.3],
    rate: [0.9, 1.1],
  },
  {
    sound: 'leaves',
    scene: 'street',
    hours: [0, 24],
    gap: [35, 110],
    gain: [0.1, 0.25],
    rate: [0.9, 1.1],
  },
  {
    sound: 'works',
    scene: 'street',
    hours: [8, 18],
    gap: [40, 120],
    gain: [0.1, 0.22],
    rate: [0.95, 1.05],
  },
  // Somebody else's feet, a street away. The player's own are not these.
  {
    sound: 'stepTileWalk',
    scene: 'street',
    hours: [6, 23],
    gap: [8, 22],
    gain: [0.1, 0.25],
    rate: [0.85, 1.15],
  },

  // --- The market. Busy, so everything here is close together.
  {
    sound: 'crate',
    scene: 'market',
    hours: [6, 20],
    gap: [10, 28],
    gain: [0.15, 0.35],
    rate: [0.88, 1.12],
  },
  {
    sound: 'cart',
    scene: 'market',
    hours: [6, 20],
    gap: [18, 50],
    gain: [0.15, 0.3],
    rate: [0.92, 1.08],
  },
  {
    sound: 'clatter',
    scene: 'market',
    hours: [6, 21],
    gap: [9, 24],
    gain: [0.12, 0.3],
    rate: [0.88, 1.14],
  },
  {
    sound: 'bottle',
    scene: 'market',
    hours: [6, 22],
    gap: [14, 40],
    gain: [0.12, 0.28],
    rate: [0.88, 1.14],
  },
  {
    sound: 'stallCall1',
    scene: 'market',
    hours: [7, 19],
    gap: [12, 32],
    gain: [0.15, 0.32],
    rate: [0.92, 1.08],
  },
  {
    sound: 'stallCall2',
    scene: 'market',
    hours: [7, 19],
    gap: [14, 36],
    gain: [0.15, 0.32],
    rate: [0.92, 1.08],
  },
  {
    sound: 'till',
    scene: 'market',
    hours: [7, 20],
    gap: [20, 55],
    gain: [0.1, 0.25],
    rate: [0.95, 1.05],
  },
  {
    sound: 'coin',
    scene: 'market',
    hours: [7, 20],
    gap: [16, 44],
    gain: [0.1, 0.22],
    rate: [0.92, 1.1],
  },
  {
    sound: 'keys',
    scene: 'market',
    hours: [7, 20],
    gap: [40, 120],
    gain: [0.1, 0.22],
    rate: [0.92, 1.1],
  },
  /*
   * The Row is out of doors, so it keeps the street's own life round the
   * clock as well as the stalls' during trading. Without these the market
   * at two in the morning was the one place in the game with a bed and
   * nothing at all over it, which is exactly when a loop gives itself up.
   */
  {
    sound: 'carPass',
    scene: 'market',
    hours: [0, 24],
    gap: [14, 40],
    gain: [0.15, 0.35],
    rate: [0.9, 1.1],
  },
  {
    sound: 'dog2',
    scene: 'market',
    hours: [0, 24],
    gap: [45, 150],
    gain: [0.1, 0.26],
    rate: [0.9, 1.1],
  },
  {
    sound: 'windGust',
    scene: 'market',
    hours: [0, 24],
    gap: [35, 100],
    gain: [0.1, 0.26],
    rate: [0.9, 1.1],
  },
  /*
   * Thunder in the rain (Lane 29). Far apart on purpose: a storm that
   * cracks every half a minute is a sound effect, one that rolls every few
   * minutes is weather. Through the walls of the flat it is low-passed.
   */
  {
    sound: 'thunder',
    scene: 'street',
    hours: [0, 24],
    gap: [70, 220],
    gain: [0.25, 0.5],
    rate: [0.85, 1.05],
    weather: 'wet',
  },
  {
    sound: 'thunder',
    scene: 'market',
    hours: [0, 24],
    gap: [70, 220],
    gain: [0.25, 0.5],
    rate: [0.85, 1.05],
    weather: 'wet',
  },
  {
    sound: 'bird1',
    scene: 'market',
    hours: [5, 19],
    gap: [20, 55],
    gain: [0.1, 0.26],
    rate: [0.9, 1.12],
  },

  // --- Indoors somewhere with people in it.
  {
    sound: 'neighbourLaugh',
    scene: 'venue',
    hours: [0, 24],
    gap: [12, 34],
    gain: [0.15, 0.35],
    rate: [0.9, 1.1],
  },
  {
    sound: 'glass',
    scene: 'venue',
    hours: [0, 24],
    gap: [14, 40],
    gain: [0.12, 0.3],
    rate: [0.88, 1.12],
  },
  {
    sound: 'clatter',
    scene: 'venue',
    hours: [0, 24],
    gap: [18, 48],
    gain: [0.1, 0.25],
    rate: [0.88, 1.12],
  },
  {
    sound: 'till',
    scene: 'venue',
    hours: [0, 24],
    gap: [30, 90],
    gain: [0.1, 0.22],
    rate: [0.95, 1.05],
  },
];

/**
 * The beds under each place, and the hours each one is wanted.
 *
 * The flat's room-by-room blend is worked out from the floor plan rather
 * than from a clock (`audio/roomTone.ts`); these are the ones that come and
 * go with the hour and the sky.
 */
export interface AmbientBed {
  readonly sound: string;
  readonly scene: AmbientScene;
  readonly hours: readonly [number, number];
  /** How loud at full strength, as a multiplier on the sound's own level. */
  readonly gain: number;
  readonly weather?: 'wet' | 'dry';
}

export const AMBIENT_BEDS: readonly AmbientBed[] = [
  // The flat.
  { sound: 'tonePipes', scene: 'flat', hours: [0, 24], gain: 0.5 },
  { sound: 'toneNextDoor', scene: 'flat', hours: [9, 23], gain: 0.45 },
  { sound: 'toneRainGlass', scene: 'flat', hours: [0, 24], gain: 0.8, weather: 'wet' },
  { sound: 'toneCrickets', scene: 'flat', hours: [21, 5], gain: 0.35, weather: 'dry' },
  // Out of doors.
  { sound: 'toneBirdsong', scene: 'street', hours: [5, 10], gain: 0.5, weather: 'dry' },
  { sound: 'toneCrickets', scene: 'street', hours: [20, 5], gain: 0.6, weather: 'dry' },
  { sound: 'toneBirdsong', scene: 'market', hours: [5, 10], gain: 0.35, weather: 'dry' },
  { sound: 'toneCrickets', scene: 'market', hours: [21, 5], gain: 0.45, weather: 'dry' },
  /*
   * The air conditioners on the facades on a warm dry afternoon (Lane 29):
   * a low mechanical hum under the street, the way a city in summer sounds.
   */
  { sound: 'acHum', scene: 'street', hours: [11, 20], gain: 0.35, weather: 'dry' },
  { sound: 'acHum', scene: 'market', hours: [11, 20], gain: 0.3, weather: 'dry' },
  // Inside a venue: the room, and whatever is playing in it.
  { sound: 'toneVenue', scene: 'venue', hours: [0, 24], gain: 1 },
  { sound: 'toneVenueMusic', scene: 'venue', hours: [0, 24], gain: 0.7 },
];
