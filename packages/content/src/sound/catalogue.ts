/**
 * The sound catalogue: every sound the game ships, the moment it plays,
 * where, on which bus, how often, and where it came from.
 *
 * `docs/design/SOUND-CATALOGUE.md` is the readable form and also lists the
 * sounds still to source. This is the data form, one entry per sound name,
 * keyed by the same names as `AUDIO_LEVELS` so a sound cannot ship without
 * an entry here (the type fails), and an entry cannot exist without a file
 * (`apps/client/src/audio/catalogue.test.ts` fails).
 *
 * How loud: the level is `AUDIO_LEVELS[id]`, and the loudness target for
 * its kind is `LOUDNESS_TARGET` (`docs/design/SOUND.md` §4). Nothing here
 * sets a gain.
 *
 * Two rules the shape enforces:
 *
 * - **No bus called `ui`.** A control never makes a sound (the founder,
 *   9 December). A sound here is always something that happened in the
 *   world, never the thumb that asked for it.
 * - **`reward` marks money landing.** Those play only after the real wallet
 *   or till transaction has answered ok; the call sites are checked by
 *   `apps/client/src/audio/rules.test.ts`.
 */

import type { AudioLevelName } from '../audio.js';
import type { SoundSourceId } from './sources.js';

/** What sort of sound it is, which sets its loudness target and its format. */
export type SoundKind =
  /** A loop that is the place itself: a room, a street, the weather. */
  | 'bed'
  /** A loop that belongs to one object: a fan, a fridge, a fountain. */
  | 'spot-loop'
  /** A single event in the world: a door, a coin, a thunderclap. */
  | 'one-shot'
  /** A one-shot the background scatters at random (a zone's `scatters`). */
  | 'scatter'
  /** A footfall. Several takes, a pitch spread, a cadence from speed. */
  | 'footstep'
  /** The theme and the home's radio. */
  | 'music'
  /** Story mode's accents and the day's grade: short, earned moments. */
  | 'accent';

/** The buses of `docs/design/SOUND.md` §4, minus `ui`, which holds nothing. */
export type CatalogueBus = 'music' | 'ambience' | 'world';

export interface SoundEntry {
  readonly kind: SoundKind;
  readonly bus: CatalogueBus;
  /** The moment it plays. */
  readonly when: string;
  /** Where in the city it is heard. */
  readonly where: string;
  /** How often: a loop, once per event, or the scatter gap. */
  readonly often: string;
  readonly source: SoundSourceId;
  /** Money landing: only after the real transaction answered ok. */
  readonly reward?: true;
}

/** Integrated loudness each kind is normalised to (LUFS), from SOUND.md §4. */
export const LOUDNESS_TARGET: Readonly<Record<SoundKind, number>> = {
  bed: -28,
  'spot-loop': -24,
  'one-shot': -20,
  scatter: -20,
  footstep: -20,
  music: -18,
  accent: -20,
};

const e = (
  kind: SoundKind,
  bus: CatalogueBus,
  source: SoundSourceId,
  when: string,
  where: string,
  often: string,
  reward?: true,
): SoundEntry => ({ kind, bus, source, when, where, often, ...(reward ? { reward } : {}) });

const EVENT = 'once per event';
const LOOP = 'loop while the place or object is live';

export const SOUND_CATALOGUE: Readonly<Record<AudioLevelName, SoundEntry>> = {
  // --- Alerts and earned moments. None is a control.
  error: e(
    'one-shot',
    'world',
    'wyzowl',
    'The connection drops, or a roommate is refused',
    'Anywhere',
    EVENT,
  ),
  success: e(
    'one-shot',
    'world',
    'wyzowl',
    'A shared task completes for the flat',
    'Anywhere',
    EVENT,
  ),
  goal: e(
    'accent',
    'world',
    'wyzowl',
    'A quest goal completes on the server',
    'Anywhere',
    'once per goal',
  ),
  needLow: e(
    'one-shot',
    'world',
    'wyzowl',
    'A need crosses into low or empty',
    'Anywhere',
    'once per crossing',
  ),
  emote: e('one-shot', 'world', 'wyzowl', 'A raccoon in the room emotes', 'Same place', EVENT),
  hour: e('one-shot', 'world', 'wyzowl', 'The sim hour turns', 'Anywhere', 'once a sim hour'),
  dayGood: e(
    'accent',
    'world',
    'wyzowl',
    'The day is graded well at midnight',
    'Anywhere',
    'once a day',
  ),
  daySoft: e(
    'accent',
    'world',
    'wyzowl',
    'The day is graded poorly at midnight',
    'Anywhere',
    'once a day',
  ),
  applause: e('one-shot', 'world', 'wyzowl', 'A crowd claps at a venue moment', 'Venues', EVENT),
  confetti: e(
    'one-shot',
    'world',
    'wyzowl',
    'A celebration lands (birthday, milestone)',
    'Flat, venues',
    EVENT,
  ),

  // --- Story mode's accents (STORY-SOUND.md layer 5). The skip tap is silent.
  storyBeat: e(
    'accent',
    'world',
    'roomate',
    'A story beat changes',
    'Story stage',
    '4-5 a journey',
  ),
  storyNext: e(
    'accent',
    'world',
    'roomate',
    'A story line advances by itself',
    'Story stage',
    'per line',
  ),
  storyArrive: e(
    'accent',
    'world',
    'roomate',
    'A story journey arrives',
    'Story stage',
    'once a journey',
  ),

  // --- Money. Rewards play after the real transaction, never on the tap.
  coin: e(
    'one-shot',
    'world',
    'wyzowl',
    'A purchase, sale or transfer succeeded',
    'Anywhere',
    EVENT,
    true,
  ),
  coinsPour: e(
    'one-shot',
    'world',
    'wyzowl',
    'A gift of money arrives from the server',
    'Anywhere',
    EVENT,
    true,
  ),
  till: e(
    'one-shot',
    'world',
    'wyzowl',
    'A till rings on a paid bill or round',
    'Shops, bar, the Mend',
    EVENT,
    true,
  ),
  notes: e(
    'one-shot',
    'world',
    'wyzowl',
    'Pay is taken off the slip',
    'Work',
    'once a shift',
    true,
  ),
  shopBell: e(
    'one-shot',
    'world',
    'wyzowl',
    'A shop door opens; the day turns over',
    'Shop doors, anywhere at 00:00',
    EVENT,
  ),

  // --- The flat's objects, played when the object really moves.
  doorOpen: e('one-shot', 'world', 'oculus', 'A wooden door opens', 'Flat, landing, venues', EVENT),
  doorClose: e(
    'one-shot',
    'world',
    'oculus',
    'A wooden door shuts',
    'Flat, landing, venues',
    EVENT,
  ),
  knock: e('one-shot', 'world', 'oculus', 'Somebody knocks at the flat', 'Flat', EVENT),
  slideOpen: e('one-shot', 'world', 'oculus', 'A sliding door or wardrobe opens', 'Flat', EVENT),
  slideClose: e('one-shot', 'world', 'oculus', 'A sliding door or wardrobe shuts', 'Flat', EVENT),
  drawerOpen: e('one-shot', 'world', 'oculus', 'A drawer opens (cook, search)', 'Flat', EVENT),
  drawerClose: e('one-shot', 'world', 'oculus', 'A drawer shuts', 'Flat', EVENT),
  fridgeOpen: e(
    'one-shot',
    'world',
    'oculus',
    'The fridge opens (server event)',
    'Flat kitchen',
    EVENT,
  ),
  fridgeClose: e(
    'one-shot',
    'world',
    'oculus',
    'The fridge shuts (server event)',
    'Flat kitchen',
    EVENT,
  ),
  bin: e('one-shot', 'world', 'oculus', 'Rubbish goes in the bin', 'Flat', EVENT),
  bucket: e('one-shot', 'world', 'oculus', 'A bucket is set down (mopping)', 'Flat', EVENT),
  bed: e('one-shot', 'world', 'oculus', 'A raccoon gets into bed', 'Flat bedrooms', EVENT),
  sit: e('one-shot', 'world', 'oculus', 'A raccoon sits on a soft seat', 'Flat, venues', EVENT),
  tapOn: e('one-shot', 'world', 'oculus', 'A tap is turned on', 'Kitchen, bathroom', EVENT),
  tapOff: e('one-shot', 'world', 'oculus', 'A tap is turned off', 'Kitchen, bathroom', EVENT),
  valve: e(
    'one-shot',
    'world',
    'oculus',
    'The shower or kettle valve turns',
    'Kitchen, bathroom',
    EVENT,
  ),
  flush: e('one-shot', 'world', 'oculus', 'The toilet flushes', 'Bathroom', EVENT),
  switchFlick: e(
    'one-shot',
    'world',
    'wyzowl',
    'A light or appliance switch is flicked in the world',
    'Flat',
    EVENT,
  ),
  latch: e('one-shot', 'world', 'wyzowl', 'The front door latches', 'Flat', EVENT),
  lock: e('one-shot', 'world', 'wyzowl', 'A door locks', 'Flat, landing', EVENT),
  blind: e('one-shot', 'world', 'wyzowl', 'A blind is drawn', 'Flat', EVENT),
  pickUp: e('one-shot', 'world', 'wyzowl', 'A thing is picked up', 'Anywhere', EVENT),
  putDown: e('one-shot', 'world', 'wyzowl', 'A thing is put down', 'Anywhere', EVENT),
  cloth: e(
    'one-shot',
    'world',
    'wyzowl',
    'Clothes change on the rail or on the raccoon',
    'Wardrobe',
    EVENT,
  ),
  glass: e('one-shot', 'world', 'wyzowl', 'A glass is set down', 'Flat, bar', EVENT),
  pageTurn: e('one-shot', 'world', 'wyzowl', 'A page turns (study, read)', 'Flat', EVENT),
  bookClose: e('one-shot', 'world', 'wyzowl', 'A book closes', 'Flat', EVENT),
  scrub: e('one-shot', 'world', 'wyzowl', 'Scrubbing during a chore', 'Flat', 'per stroke'),
  zip: e('one-shot', 'world', 'wyzowl', 'A bag is zipped', 'Flat', EVENT),
  drip: e('scatter', 'ambience', 'wyzowl', 'A tap drips', 'Flat', 'every 30-90 s'),
  splash: e('one-shot', 'world', 'wyzowl', 'Water splashes (wash, shower)', 'Bathroom', EVENT),
  doorbell: e('one-shot', 'world', 'wyzowl', 'The flat doorbell rings', 'Flat', EVENT),
  phoneRing: e(
    'one-shot',
    'world',
    'wyzowl',
    'A call arrives on the in-game phone',
    'Anywhere',
    EVENT,
  ),
  phoneBuzz: e(
    'one-shot',
    'world',
    'wyzowl',
    'A message arrives on the in-game phone',
    'Anywhere',
    EVENT,
  ),
  alarm: e(
    'one-shot',
    'world',
    'wyzowl',
    'A need turns critical; the morning alarm',
    'Anywhere',
    EVENT,
  ),
  typing: e(
    'one-shot',
    'world',
    'wyzowl',
    'A raccoon types at a laptop',
    'Flat desks',
    'per burst',
  ),

  // --- Footsteps in shoes. Only when footwear is on (barefoot is the default).
  stepWalk: e(
    'footstep',
    'world',
    'oculus',
    'A step in shoes on boards or tarmac',
    'Flat, road',
    'walk cadence',
  ),
  stepRun: e(
    'footstep',
    'world',
    'oculus',
    'A running step in shoes on boards',
    'Flat, road',
    'run cadence',
  ),
  stepTileWalk: e(
    'footstep',
    'world',
    'oculus',
    'A step in shoes on tile or paving',
    'Kitchen, pavement',
    'walk cadence',
  ),
  stepTileRun: e(
    'footstep',
    'world',
    'oculus',
    'A running step in shoes on tile',
    'Kitchen, pavement',
    'run cadence',
  ),
  stepRugWalk: e(
    'footstep',
    'world',
    'oculus',
    'A step in shoes on a rug or ground',
    'Rugs, ground',
    'walk cadence',
  ),
  stepRugRun: e(
    'footstep',
    'world',
    'oculus',
    'A running step in shoes on a rug',
    'Rugs, ground',
    'run cadence',
  ),

  // --- The beds.
  toneRoom: e('bed', 'ambience', 'oculus', 'Standing in a living room or bedroom', 'Flat 3B', LOOP),
  toneKitchen: e('bed', 'ambience', 'oculus', 'Standing in the kitchen', 'Flat 3B', LOOP),
  toneBathroom: e('bed', 'ambience', 'oculus', 'Standing in the bathroom', 'Flat 3B', LOOP),
  toneBalcony: e(
    'bed',
    'ambience',
    'oculus',
    'On the balcony, the street open below',
    'Flat 3B',
    LOOP,
  ),
  toneStreet: e(
    'bed',
    'ambience',
    'oculus',
    'Out of doors, scaled by the crowd curve',
    'Market Row',
    LOOP,
  ),
  toneMarket: e(
    'bed',
    'ambience',
    'oculus',
    'Out of doors while the stalls trade',
    'Market Row',
    LOOP,
  ),
  toneRain: e('bed', 'ambience', 'oculus', 'Out of doors in rain or overcast', 'Outdoors', LOOP),
  toneVenue: e('bed', 'ambience', 'oculus', 'Inside a venue', 'Venues', LOOP),
  toneNight: e('bed', 'ambience', 'constructive', 'Late at night', 'Outdoors', LOOP),
  fridgeHum: e(
    'spot-loop',
    'ambience',
    'oculus',
    'Always: the fridge, by the kitchen weight',
    'Flat kitchen',
    LOOP,
  ),
  kettle: e(
    'spot-loop',
    'ambience',
    'oculus',
    'While a kettle boils or a pot cooks',
    'Kitchen',
    'while the verb runs',
  ),
  waterRun: e(
    'spot-loop',
    'ambience',
    'oculus',
    'While a tap or shower runs',
    'Kitchen, bathroom',
    'while the verb runs',
  ),
  tv: e(
    'spot-loop',
    'ambience',
    'constructive',
    'While somebody watches or plays',
    'Living room',
    'while the verb runs',
  ),

  // --- Music.
  musicTitle: e('music', 'music', 'constructive', 'The title and menus', 'Menus', LOOP),
  musicPlay: e('music', 'music', 'constructive', "The home's radio", 'At home only (D-S1)', LOOP),

  // --- The living background.
  toneCrickets: e(
    'bed',
    'ambience',
    'oculus',
    'Dry nights',
    'Flat (through glass), outdoors',
    'night loop',
  ),
  toneBirdsong: e('bed', 'ambience', 'oculus', 'Dry dawns 05-10', 'Outdoors', 'dawn loop'),
  toneRainGlass: e('bed', 'ambience', 'oculus', 'Rain heard on the windows', 'Flat', 'wet loop'),
  tonePipes: e('bed', 'ambience', 'oculus', 'The building around the flat', 'Flat', LOOP),
  toneNextDoor: e(
    'bed',
    'ambience',
    'constructive',
    'The neighbours, 09-23',
    'Flat (through the wall)',
    'day loop',
  ),
  toneVenueMusic: e('bed', 'ambience', 'constructive', "A venue's own speakers", 'Venues', LOOP),
  clockTick: e('scatter', 'ambience', 'constructive', 'A clock ticks', 'Flat', 'every 18-40 s'),
  creak: e('scatter', 'ambience', 'oculus', 'A floorboard settles', 'Flat', 'every 25-70 s'),
  pipeKnock: e(
    'scatter',
    'ambience',
    'oculus',
    'A pipe knocks in the wall',
    'Flat',
    'every 40-120 s',
  ),
  neighbourTalk: e(
    'scatter',
    'ambience',
    'oculus',
    'Neighbours talk, no words',
    'Flat, 08-23',
    'every 45-140 s',
  ),
  neighbourLaugh: e(
    'scatter',
    'ambience',
    'oculus',
    'Somebody laughs',
    'Flat, venues',
    'every 12-180 s',
  ),
  kettleClick: e(
    'scatter',
    'ambience',
    'oculus',
    "A neighbour's kettle clicks off",
    'Flat mornings',
    'every 50-150 s',
  ),
  carPass: e(
    'scatter',
    'ambience',
    'oculus',
    'A car goes by',
    'Street, market, flat window',
    'every 9-80 s',
  ),
  carDoor: e(
    'scatter',
    'ambience',
    'oculus',
    'A car door; a cab boarded or left',
    'Street, kerb',
    'every 30-90 s',
  ),
  tramPass: e('scatter', 'ambience', 'oculus', 'A tram goes by', 'Street, 05-24', 'every 50-160 s'),
  bird1: e(
    'scatter',
    'ambience',
    'oculus',
    'A bird calls',
    'Street, market, by day',
    'every 14-55 s',
  ),
  bird2: e('scatter', 'ambience', 'oculus', 'A bird calls', 'Street, by day', 'every 16-45 s'),
  bird3: e('scatter', 'ambience', 'oculus', 'A bird calls', 'Street, by day', 'every 18-50 s'),
  dog1: e(
    'scatter',
    'ambience',
    'oculus',
    'A dog barks streets away',
    'Street, flat at night',
    'every 40-200 s',
  ),
  dog2: e(
    'scatter',
    'ambience',
    'oculus',
    'A dog barks streets away',
    'Street, market',
    'every 45-160 s',
  ),
  windGust: e(
    'scatter',
    'ambience',
    'constructive',
    'A gust of wind',
    'Outdoors',
    'every 30-100 s',
  ),
  leaves: e('scatter', 'ambience', 'oculus', 'Leaves stir', 'Street', 'every 35-110 s'),
  works: e(
    'scatter',
    'ambience',
    'oculus',
    'Building work a street away, 08-18',
    'Street',
    'every 40-120 s',
  ),
  crate: e(
    'scatter',
    'ambience',
    'oculus',
    'A crate lands on a stall',
    'Market, 06-20',
    'every 10-28 s',
  ),
  cart: e('scatter', 'ambience', 'oculus', 'A trolley is dragged', 'Market', 'every 18-50 s'),
  clatter: e(
    'scatter',
    'ambience',
    'oculus',
    'Crockery clatters',
    'Market, venues',
    'every 9-48 s',
  ),
  bottle: e('scatter', 'ambience', 'oculus', 'A bottle is set down', 'Market', 'every 14-40 s'),
  stallCall1: e(
    'scatter',
    'ambience',
    'oculus',
    'A trader laughs',
    'Market, 07-19',
    'every 12-32 s',
  ),
  stallCall2: e(
    'scatter',
    'ambience',
    'oculus',
    'A trader laughs',
    'Market, 07-19',
    'every 14-36 s',
  ),
  keys: e(
    'scatter',
    'ambience',
    'oculus',
    'Keys change hands; a vehicle is handed over',
    'Market, forecourt',
    'every 40-120 s',
    true,
  ),

  // --- The Mend, ours.
  toneWard: e('bed', 'ambience', 'roomate', 'Inside the Mend', 'The Mend', LOOP),
  monitorBeep: e(
    'spot-loop',
    'ambience',
    'roomate',
    'Monitors at each bed',
    'The Mend ward',
    'about once a second',
  ),
  callChime: e(
    'one-shot',
    'ambience',
    'roomate',
    'The next number is called',
    'The Mend reception',
    EVENT,
  ),

  // --- Lane 29, 14 December. Barefoot by surface: the default footwear.
  padBoard: e(
    'footstep',
    'world',
    'freesound-205835',
    'A barefoot step on boards',
    'Flat living rooms, landings',
    'walk/run cadence',
  ),
  padRug: e(
    'footstep',
    'world',
    'freesound-205835',
    'A barefoot step on a rug',
    'Rugs',
    'walk/run cadence',
  ),
  padTile: e(
    'footstep',
    'world',
    'freesound-338106',
    'A barefoot step on tile',
    'Kitchen, bathroom, stairwell',
    'walk/run cadence',
  ),
  padStone: e(
    'footstep',
    'world',
    'freesound-596538',
    'A barefoot step on paving or tarmac',
    'Pavements, roads, the square',
    'walk/run cadence',
  ),
  padGrass: e(
    'footstep',
    'world',
    'freesound-720441',
    'A barefoot step on grass or earth',
    'Lawns, verges, the square',
    'walk/run cadence',
  ),

  // --- Crossings: doors, the lift and its bell.
  glassDoorOpen: e(
    'one-shot',
    'world',
    'oculus',
    'A glass shop or clinic door opens',
    'Grocer, the Mend',
    'per crossing',
  ),
  glassDoorClose: e(
    'one-shot',
    'world',
    'oculus',
    'A glass door swings shut behind',
    'Grocer, the Mend',
    'per crossing',
  ),
  frontDoorKnob: e(
    'one-shot',
    'world',
    'oculus',
    'A front door handle turns',
    'Number 14, flats',
    'per crossing',
  ),
  doorUnlock: e(
    'one-shot',
    'world',
    'oculus',
    'A key turns in a front door',
    'Flat 3B front door',
    'per crossing home',
  ),
  garageDoor: e(
    'one-shot',
    'world',
    'oculus',
    'A garage or shutter door rolls',
    'Garages, shopfront shutters',
    EVENT,
  ),
  liftDoorOpen: e(
    'one-shot',
    'world',
    'oculus',
    'The lift doors slide open on arrival',
    'Number 14 lift',
    'per lift ride',
  ),
  liftDoorClose: e(
    'one-shot',
    'world',
    'oculus',
    'The lift doors slide shut on departure',
    'Number 14 lift',
    'per lift ride',
  ),
  liftDing: e(
    'one-shot',
    'world',
    'roomate',
    'The lift arrives at a floor',
    'Number 14 lift',
    'per lift ride',
  ),

  // --- Home appliances.
  fanLoop: e('spot-loop', 'ambience', 'oculus', 'A fan is running', 'Any room with a fan', LOOP),
  fanOn: e('one-shot', 'world', 'oculus', 'A fan spins up', 'Any room with a fan', EVENT),
  fanOff: e('one-shot', 'world', 'oculus', 'A fan spins down', 'Any room with a fan', EVENT),
  acHum: e(
    'spot-loop',
    'ambience',
    'oculus',
    'An air conditioner runs; units on warm afternoons',
    'Rooms with AC; flat window and street, 11-20',
    LOOP,
  ),
  acOn: e('one-shot', 'world', 'oculus', 'An air conditioner starts', 'Rooms with AC', EVENT),
  acOff: e('one-shot', 'world', 'oculus', 'An air conditioner stops', 'Rooms with AC', EVENT),

  // --- Weather.
  windLight: e(
    'bed',
    'ambience',
    'freesound-697217',
    'Overcast or drizzly air',
    'Outdoors',
    'weather loop',
  ),
  windStrong: e(
    'bed',
    'ambience',
    'freesound-459981',
    'Rain: the wind under it',
    'Outdoors',
    'weather loop',
  ),
  thunder: e(
    'scatter',
    'ambience',
    'freesound-244053',
    'Thunder rolls in the rain',
    'Outdoors',
    'every 70-220 s when wet',
  ),
  thunderIndoor: e(
    'scatter',
    'ambience',
    'freesound-244053',
    'Thunder through the walls',
    'Flat',
    'every 80-240 s when wet',
  ),

  // --- Night beds: a district's night is its own recording, never its day turned down.
  toneRowNight: e(
    'bed',
    'ambience',
    'freesound-427841',
    'Night on Market Row, 21-05',
    'Market Row',
    'night loop, eased in over the phase',
  ),
  toneSquareNight: e(
    'bed',
    'ambience',
    'oculus',
    'Night over the square: crickets, a far owl',
    'Fairlight Square',
    'night loop, by distance',
  ),

  toneLarkhillNight: e(
    'bed',
    'ambience',
    'freesound-162317',
    'Night in Larkhill: suburban crickets, a far car',
    'Larkhill',
    'night loop, eased in over the phase',
  ),
  toneOldLanesNight: e(
    'bed',
    'ambience',
    'freesound-584048',
    'Night in the Old Lanes: a narrow alley, close walls',
    'The Old Lanes',
    'night loop, eased in over the phase',
  ),
  toneHillcrestNight: e(
    'bed',
    'ambience',
    'freesound-482687',
    'Night on Hillcrest: crickets, dogs and the city far below',
    'Hillcrest',
    'night loop, eased in over the phase',
  ),
  toneTowerQuayNight: e(
    'bed',
    'ambience',
    'freesound-385104',
    'Night on Tower Quay: city hum over the river',
    'Tower Quay',
    'night loop, eased in over the phase',
  ),
  toneLampsideNight: e(
    'bed',
    'ambience',
    'freesound-270881',
    'Night in Lampside: streets still out, voices far off',
    'Lampside',
    'night loop, eased in over the phase',
  ),
  toneGreenNight: e(
    'bed',
    'ambience',
    'freesound-451946',
    'Night on The Green: crickets in the park, an owl, the skyline far off',
    'The Green',
    'night loop, eased in over the phase',
  ),

  // --- Crowd walla by density. Low-passed where a voice could be made out.
  wallaOutSparse: e(
    'bed',
    'ambience',
    'freesound-703644',
    'A few people out: voices passing',
    'Outdoors, crowd share 0.03-0.45',
    'loop, by crowd share',
  ),
  wallaOutBusy: e(
    'bed',
    'ambience',
    'freesound-634880',
    'A busy street murmur',
    'Outdoors, crowd share 0.25-0.85',
    'loop, by crowd share',
  ),
  wallaOutPacked: e(
    'bed',
    'ambience',
    'freesound-405308',
    'A packed street or festival crowd',
    'Outdoors, crowd share over 0.62',
    'loop, by crowd share',
  ),
  wallaInSparse: e(
    'bed',
    'ambience',
    'freesound-46310',
    'A quiet room with a few people',
    'Venues and shops, low share',
    'loop, by crowd share',
  ),
  wallaInBusy: e(
    'bed',
    'ambience',
    'freesound-465699',
    'A busy room',
    'Venues and shops, middle share',
    'loop, by crowd share',
  ),
  wallaInPacked: e(
    'bed',
    'ambience',
    'freesound-451733',
    'A packed hall',
    'Venues, the market hall, high share',
    'loop, by crowd share',
  ),

  // --- Brand venues by category, and vehicle engine sets.
  toneRestaurantKitchen: e(
    'bed',
    'ambience',
    'freesound-870512',
    'A kitchen behind the counter: extractor, water, pans',
    'Fried chicken, burgers, pizza, noodles, grill, late food, food court',
    'loop while the venue is open',
  ),
  griddleSizzle: e(
    'spot-loop',
    'ambience',
    'freesound-342638',
    'Meat on a hot griddle',
    'Burgers, fried chicken, grill house, late food',
    'loop while the venue is open',
  ),
  wokFlame: e(
    'spot-loop',
    'ambience',
    'freesound-194636',
    'A wok on full flame',
    'Noodle bars',
    'loop while the venue is open',
  ),
  fryerBasket: e(
    'one-shot',
    'world',
    'freesound-637625',
    'A fryer basket lifted and set down',
    'Fried chicken, late food (a cook at work)',
    'per order',
  ),
  espressoMachine: e(
    'spot-loop',
    'ambience',
    'freesound-402845',
    'The espresso machine working',
    'Coffee shops',
    'loop while the cafe is open',
  ),
  toneCafe: e(
    'bed',
    'ambience',
    'freesound-332271',
    'A cafe room: cups, cutlery, low talk (no words)',
    'Coffee shops',
    'loop while the cafe is open',
  ),
  toneSupermarket: e(
    'bed',
    'ambience',
    'freesound-421858',
    'Freezers, trolley wheels, checkout beeps',
    'Supermarkets (the grocer)',
    'loop while the shop is open',
  ),
  tonePharmacy: e(
    'bed',
    'ambience',
    'freesound-766036',
    'A pharmacy floor: a quiet counter, paper bags',
    'Pharmacies',
    'loop while the pharmacy is open',
  ),
  toneBakery: e(
    'bed',
    'ambience',
    'freesound-745877',
    'The oven door and trays in a bakery',
    'Bakeries',
    'loop while the bakery is open',
  ),
  carIdle: e(
    'spot-loop',
    'ambience',
    'oculus',
    'A car engine idling',
    'The car the player drives',
    'loop while stopped',
  ),
  carDrive: e(
    'spot-loop',
    'ambience',
    'oculus',
    'A car engine under way, pitched by speed',
    'The car the player drives',
    'loop while moving',
  ),
  carPullAway: e(
    'one-shot',
    'world',
    'freesound-175836',
    'A car pulling away from a stop',
    'The car the player drives; traffic at lights',
    'per pull-away',
  ),
  bikeIdle: e(
    'spot-loop',
    'ambience',
    'freesound-119455',
    'A motorbike idling',
    'Motorbikes and scooters',
    'loop while stopped',
  ),
  bikeDrive: e(
    'spot-loop',
    'ambience',
    'freesound-724078',
    'A motorbike cruising, pitched by speed',
    'Motorbikes and scooters',
    'loop while moving',
  ),
  bikePullAway: e(
    'one-shot',
    'world',
    'freesound-420464',
    'A motorbike pulling away',
    'Motorbikes and scooters',
    'per pull-away',
  ),
  bikePass: e(
    'one-shot',
    'world',
    'freesound-484486',
    'A motorbike going past',
    'Traffic',
    'per pass',
  ),
  busIdle: e(
    'spot-loop',
    'ambience',
    'freesound-540398',
    'A bus engine idling',
    'Buses and coaches, at stops',
    'loop while stopped',
  ),
  busPullAway: e(
    'one-shot',
    'world',
    'freesound-263111',
    'A bus pulling away from a stop',
    'Buses and coaches',
    'per pull-away',
  ),
  busPass: e('one-shot', 'world', 'freesound-110130', 'A bus going past', 'Traffic', 'per pass'),

  // --- Fairlight Square.
  toneGarden: e(
    'bed',
    'ambience',
    'oculus',
    'Trees and birds over the square, by day',
    'Fairlight Square',
    'day loop, by distance',
  ),
  toneFountain: e(
    'spot-loop',
    'ambience',
    'oculus',
    'The fountain plays',
    'Fairlight Square fountain',
    'loop, by distance',
  ),
};
