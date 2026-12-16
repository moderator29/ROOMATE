/**
 * The zone registry: what each place sounds like (SOUND.md §3, §5, §6).
 *
 * One table instead of a switch in every system. A zone is a district out
 * of doors or an interior, and it carries its beds (each with its hours,
 * its weather and what drives its level), the life scattered over them, the
 * spot emitters fixed to its objects, and the portals that let another
 * zone in. The four old scenes (`flat`, `street`, `market`, `venue`) are
 * four of these, so story mode keeps working unchanged.
 *
 * Nothing here knows what a speaker is. The client's `audio/engine/rules.ts`
 * does the choosing and is tested against this table.
 */

import type { AmbientScene, AudioLevelName } from '../audio.js';
import { FLAT_3B } from '../apartment/flat-3b.js';
import { MEND_SOUND, THE_MEND } from '../city/hospital.js';
import type { EmitterClass, SoundPortalKind } from './mix.js';
import { APPLIANCE_SOUND, BRAND_CATEGORY_BED } from '../sound/placement.js';

export const SOUND_ZONE_IDS = [
  'market-row',
  'market-row-side',
  'number-14',
  'flat-3b',
  'venue',
  'the-mend',
  // Lane 29: the districts beyond the Row, each with its own night.
  'larkhill',
  'old-lanes',
  'hillcrest',
  'tower-quay',
  'lampside',
  'the-green',
  'deep-end',
  'thin-air',
  'mall-atrium',
  'tower-lobby',
  'hotel-lobby',
  'station-concourse',
  'station-platform',
  'train-cabin',
  'waterfront',
  'airport-edge',
  'ring-road',
] as const;

export type SoundZoneId = (typeof SOUND_ZONE_IDS)[number];

export type SoundZoneKind = 'district' | 'interior';

/**
 * What a bed's level follows, on top of its own gain.
 *
 * - `constant`: nothing; it plays at its gain inside its hours.
 * - `crowd`: the street's crowd curve times the weather's crowd share, with
 *   a floor at `STREET_QUIET` (traffic never stops).
 * - `stalls`: the walla of people talking: the share of people near the
 *   ear when a scene counts them (`setNearbyPeople`), otherwise the hour's
 *   crowd share; squared, so voices fall away faster than the traffic.
 * - `rain`: the rain's intensity, a fifth lower at night.
 * - `wind`: the wind between calm and gale.
 *
 * People talking is not a drive: walla beds carry a `peopleBand` on the
 * people near the ear (`wallaBeds`, D-S13), and wind beds a `windBand`.
 */
export type BedDrive = 'constant' | 'crowd' | 'stalls' | 'rain' | 'snow' | 'wind';

export interface ZoneBed {
  readonly sound: AudioLevelName;
  /** At full strength, as a multiplier on the sound's own level. */
  readonly gain: number;
  /** [from, to) on a 24-hour clock; a window that wraps midnight has from > to. */
  readonly hours?: readonly [number, number];
  readonly weather?: 'wet' | 'dry';
  readonly drive?: BedDrive;
  /**
   * A live number a scene hands the engine (`setSoundInput`), multiplied in:
   * the flat's room-by-room blend is worked out from where the raccoon
   * stands, not from a clock.
   */
  readonly input?: string;
  /** The input's value until a scene sets it. */
  readonly inputDefault?: number;
  /**
   * The wind speeds, in metres a second, this bed covers: a light-wind bed
   * and a strong-wind bed cross-fade where their bands overlap
   * (`WEATHER_AUDIO.windBandFadeMps`). Only for beds on the `wind` drive.
   */
  readonly windBand?: readonly [number, number];
  /**
   * The share of a busy street's people (0 to 1) this bed covers: three
   * walla densities cross-fade as the people near the ear thin out or
   * gather (`CROWD_HEARING.bandFade`). Without a count, the hour's crowd.
   */
  readonly peopleBand?: readonly [number, number];
  /**
   * A day or a night bed (Lane 29, `NIGHT_BED`): a night bed rises across
   * dusk and a day bed hands over to it, keeping a floor of itself, so a
   * district's night is its own recording, never its day turned down.
   */
  readonly phase?: 'day' | 'night';
  /** For a `peopleBand` bed: scales the people share (a room holds its crowd closer than a street). */
  readonly share?: number;
}

export interface ZoneScatter {
  readonly sound: AudioLevelName;
  readonly hours: readonly [number, number];
  /** Seconds between two of these: the shortest and the longest wait. */
  readonly gap: readonly [number, number];
  /** As a multiplier on the sound's own level: lowest, highest. */
  readonly gain: readonly [number, number];
  /** Playback rate: lowest, highest. */
  readonly rate: readonly [number, number];
  readonly weather?: 'wet' | 'dry';
  /**
   * `wind`: louder and more frequent as the wind rises (gusts, leaves).
   * `people`: follows the people near the ear (other feet, laughter, stall
   * calls), and stops when nobody is about.
   */
  readonly drive?: 'wind' | 'people';
}

/** A point in a zone's own metres: the same frame the raccoon moves in. */
export interface SoundPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A spot emitter fixed to an object in the zone. */
export interface ZoneEmitter {
  readonly id: string;
  readonly sound: AudioLevelName;
  readonly at: SoundPoint;
  readonly cls: EmitterClass;
  /** A state of the object, not a mix level. */
  readonly gain?: number;
  readonly loop?: boolean;
  /**
   * Music from a thing in the world (the home's radio) rides the music
   * slider; everything else is world sound. Default `world`.
   */
  readonly bus?: 'world' | 'music';
  /** A one-shot that repeats: first after `first` seconds, then every `every`. */
  readonly pulse?: { readonly first: number; readonly every: readonly [number, number] };
}

/** A door or window that lets another zone's sound through. */
export interface ZonePortal {
  readonly id: string;
  readonly to: SoundZoneId;
  readonly kind: SoundPortalKind;
  /** The opening as a box on the floor plan, in the zone's own metres. */
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
}

export interface SoundZone {
  readonly id: SoundZoneId;
  readonly kind: SoundZoneKind;
  /** The district an interior stands in: its bed is heard through the walls. */
  readonly outside?: SoundZoneId;
  /** How much of the outside gets in, 0 (bunker) to 1 (no walls). */
  readonly insulation?: number;
  readonly beds: readonly ZoneBed[];
  readonly scatters: readonly ZoneScatter[];
  readonly emitters?: readonly ZoneEmitter[];
  readonly portals?: readonly ZonePortal[];
  /** The input that opens the reverb send (the bathroom's tile). */
  readonly reverbInput?: string;
  /** The announcement chime (`announce`): a chime and a subtitle, never a voice (D-S4). */
  readonly chime?: AudioLevelName;
}

/* ------------------------------------------------- wind and people talking */

/** Wind in two strengths, cross-faded by wind speed. Real recordings. */
function windBeds(gain: number): readonly ZoneBed[] {
  return [
    { sound: 'windLight', gain, drive: 'wind', windBand: [0, 9] },
    { sound: 'windStrong', gain, drive: 'wind', windBand: [7, 60] },
  ];
}

/**
 * People talking, in three densities chosen by the people near the ear: a
 * few voices, a busy pavement, a packed one. Out of doors and indoors are
 * different recordings (a room's walla has its walls in it). Silent when
 * nobody is about. Real recordings; they need a listen for words.
 */
const PEOPLE_TIERS = [
  [0.03, 0.35],
  [0.25, 0.75],
  // Open at the top: a street fuller than full is still packed.
  [0.65, 2],
] as const;
function wallaBeds(
  where: 'out' | 'in',
  gain: number,
  hours?: readonly [number, number],
): readonly ZoneBed[] {
  const files =
    where === 'out'
      ? (['wallaOutSparse', 'wallaOutBusy', 'wallaOutPacked'] as const)
      : (['wallaInSparse', 'wallaInBusy', 'wallaInPacked'] as const);
  return files.map((sound, tier) => ({
    sound,
    gain,
    peopleBand: PEOPLE_TIERS[tier] ?? [0, 1],
    ...(hours === undefined ? {} : { hours }),
  }));
}

/* ------------------------------------------------------------ the life */

/** Thunder in the rain, through the walls (Lane 29): far apart, so it is weather. */
const THUNDER_INDOOR: ZoneScatter = {
  sound: 'thunderIndoor',
  hours: [0, 24],
  gap: [80, 240],
  gain: [0.25, 0.5],
  rate: [0.85, 1.05],
  weather: 'wet',
};

/** Thunder out of doors in the rain. */
const THUNDER: ZoneScatter = {
  sound: 'thunder',
  hours: [0, 24],
  gap: [70, 220],
  gain: [0.25, 0.5],
  rate: [0.85, 1.05],
  weather: 'wet',
};

/** The flat: somebody else's building, heard through it. */
const FLAT_LIFE: readonly ZoneScatter[] = [
  THUNDER_INDOOR,
  { sound: 'clockTick', hours: [0, 24], gap: [18, 40], gain: [0.2, 0.4], rate: [0.94, 1.06] },
  { sound: 'creak', hours: [0, 24], gap: [25, 70], gain: [0.15, 0.35], rate: [0.9, 1.1] },
  { sound: 'pipeKnock', hours: [0, 24], gap: [40, 120], gain: [0.15, 0.3], rate: [0.9, 1.1] },
  { sound: 'drip', hours: [0, 24], gap: [30, 90], gain: [0.1, 0.25], rate: [0.92, 1.12] },
  // The neighbours keep ordinary hours, and are never understandable.
  { sound: 'neighbourTalk', hours: [8, 23], gap: [45, 140], gain: [0.12, 0.3], rate: [0.9, 1.05] },
  {
    sound: 'neighbourLaugh',
    hours: [11, 24],
    gap: [60, 180],
    gain: [0.12, 0.28],
    rate: [0.92, 1.08],
  },
  { sound: 'kettleClick', hours: [6, 11], gap: [50, 150], gain: [0.15, 0.3], rate: [0.95, 1.05] },
  // Through the window: the street the flat is above.
  { sound: 'carPass', hours: [6, 23], gap: [25, 80], gain: [0.08, 0.2], rate: [0.92, 1.08] },
  { sound: 'dog1', hours: [20, 6], gap: [60, 200], gain: [0.08, 0.18], rate: [0.9, 1.1] },
];

/** The stairwell: the same building, with less of anybody's own room in it. */
const STAIRWELL_LIFE: readonly ZoneScatter[] = [
  THUNDER_INDOOR,
  { sound: 'creak', hours: [0, 24], gap: [20, 60], gain: [0.15, 0.35], rate: [0.9, 1.1] },
  { sound: 'pipeKnock', hours: [0, 24], gap: [35, 100], gain: [0.15, 0.3], rate: [0.9, 1.1] },
  { sound: 'neighbourTalk', hours: [8, 23], gap: [40, 120], gain: [0.1, 0.25], rate: [0.9, 1.05] },
  { sound: 'keys', hours: [7, 23], gap: [50, 150], gain: [0.1, 0.22], rate: [0.92, 1.1] },
];

/** Out of doors off the Row: traffic, birds, dogs, somebody's feet. */
const STREET_LIFE: readonly ZoneScatter[] = [
  THUNDER,
  { sound: 'carPass', hours: [0, 24], gap: [9, 26], gain: [0.2, 0.5], rate: [0.9, 1.1] },
  { sound: 'carDoor', hours: [7, 22], gap: [30, 90], gain: [0.15, 0.35], rate: [0.92, 1.08] },
  { sound: 'tramPass', hours: [5, 24], gap: [50, 160], gain: [0.15, 0.4], rate: [0.95, 1.05] },
  { sound: 'bird1', hours: [5, 19], gap: [14, 40], gain: [0.12, 0.3], rate: [0.9, 1.12] },
  { sound: 'bird2', hours: [5, 19], gap: [16, 45], gain: [0.12, 0.3], rate: [0.9, 1.12] },
  { sound: 'bird3', hours: [5, 19], gap: [18, 50], gain: [0.12, 0.3], rate: [0.9, 1.12] },
  { sound: 'dog1', hours: [0, 24], gap: [40, 140], gain: [0.12, 0.3], rate: [0.9, 1.1] },
  { sound: 'dog2', hours: [0, 24], gap: [50, 160], gain: [0.12, 0.3], rate: [0.9, 1.1] },
  {
    sound: 'windGust',
    hours: [0, 24],
    gap: [30, 90],
    gain: [0.12, 0.3],
    rate: [0.9, 1.1],
    drive: 'wind',
  },
  {
    sound: 'leaves',
    hours: [0, 24],
    gap: [35, 110],
    gain: [0.1, 0.25],
    rate: [0.9, 1.1],
    drive: 'wind',
  },
  { sound: 'works', hours: [8, 18], gap: [40, 120], gain: [0.1, 0.22], rate: [0.95, 1.05] },
  // Somebody else's feet, a street away. The player's own are not these.
  {
    sound: 'stepTileWalk',
    hours: [6, 23],
    gap: [8, 22],
    gain: [0.1, 0.25],
    rate: [0.85, 1.15],
    drive: 'people',
  },
];

/**
 * The Row: busy, so everything is close together. It keeps the street's own
 * life round the clock as well as the stalls' during trading, so the market
 * at two in the morning still has something over its bed.
 */
const MARKET_LIFE: readonly ZoneScatter[] = [
  THUNDER,
  { sound: 'crate', hours: [6, 20], gap: [10, 28], gain: [0.15, 0.35], rate: [0.88, 1.12] },
  { sound: 'cart', hours: [6, 20], gap: [18, 50], gain: [0.15, 0.3], rate: [0.92, 1.08] },
  { sound: 'clatter', hours: [6, 21], gap: [9, 24], gain: [0.12, 0.3], rate: [0.88, 1.14] },
  { sound: 'bottle', hours: [6, 22], gap: [14, 40], gain: [0.12, 0.28], rate: [0.88, 1.14] },
  {
    sound: 'stallCall1',
    hours: [7, 19],
    gap: [12, 32],
    gain: [0.15, 0.32],
    rate: [0.92, 1.08],
    drive: 'people',
  },
  {
    sound: 'stallCall2',
    hours: [7, 19],
    gap: [14, 36],
    gain: [0.15, 0.32],
    rate: [0.92, 1.08],
    drive: 'people',
  },
  { sound: 'till', hours: [7, 20], gap: [20, 55], gain: [0.1, 0.25], rate: [0.95, 1.05] },
  { sound: 'coin', hours: [7, 20], gap: [16, 44], gain: [0.1, 0.22], rate: [0.92, 1.1] },
  { sound: 'keys', hours: [7, 20], gap: [40, 120], gain: [0.1, 0.22], rate: [0.92, 1.1] },
  { sound: 'carPass', hours: [0, 24], gap: [14, 40], gain: [0.15, 0.35], rate: [0.9, 1.1] },
  { sound: 'dog2', hours: [0, 24], gap: [45, 150], gain: [0.1, 0.26], rate: [0.9, 1.1] },
  {
    sound: 'windGust',
    hours: [0, 24],
    gap: [35, 100],
    gain: [0.1, 0.26],
    rate: [0.9, 1.1],
    drive: 'wind',
  },
  { sound: 'bird1', hours: [5, 19], gap: [20, 55], gain: [0.1, 0.26], rate: [0.9, 1.12] },
];

/** Out of doors after dark, anywhere in town: a siren streets away, now and then. */
const NIGHT_STREET_LIFE: readonly ZoneScatter[] = [
  { sound: 'sirenFar', hours: [22, 5], gap: [120, 300], gain: [0.25, 0.5], rate: [0.94, 1.04] },
];

/**
 * Lampside, the nightlife quarter: quiet by day, voices building through
 * the evening, taxis at the rank, bottles into crates. The clubs' bass
 * comes through their walls from their own rigs (`CLUB_SOUNDS`).
 */
const LAMPSIDE_LIFE: readonly ZoneScatter[] = [
  { sound: 'bird1', hours: [6, 12], gap: [25, 70], gain: [0.1, 0.24], rate: [0.9, 1.1] },
  { sound: 'carPass', hours: [0, 24], gap: [15, 45], gain: [0.15, 0.35], rate: [0.9, 1.1] },
  { sound: 'carDoor', hours: [18, 5], gap: [20, 60], gain: [0.15, 0.32], rate: [0.92, 1.08] },
  { sound: 'bottle', hours: [20, 5], gap: [18, 50], gain: [0.12, 0.28], rate: [0.88, 1.12] },
  {
    sound: 'neighbourLaugh',
    hours: [19, 4],
    gap: [10, 30],
    gain: [0.15, 0.35],
    rate: [0.9, 1.1],
    drive: 'people',
  },
  { sound: 'sirenFar', hours: [22, 5], gap: [100, 240], gain: [0.25, 0.5], rate: [0.94, 1.04] },
  {
    sound: 'windGust',
    hours: [0, 24],
    gap: [40, 110],
    gain: [0.1, 0.24],
    rate: [0.9, 1.1],
    drive: 'wind',
  },
];

/** Inside a club: the crowd, the bar. The music is the club's rig. */
const CLUB_LIFE: readonly ZoneScatter[] = [
  { sound: 'glass', hours: [0, 24], gap: [8, 24], gain: [0.15, 0.32], rate: [0.88, 1.12] },
  { sound: 'neighbourLaugh', hours: [0, 24], gap: [9, 26], gain: [0.15, 0.35], rate: [0.9, 1.1] },
  { sound: 'bottle', hours: [0, 24], gap: [20, 50], gain: [0.12, 0.26], rate: [0.88, 1.12] },
];

/** Indoors somewhere with people in it. */
const VENUE_LIFE: readonly ZoneScatter[] = [
  { sound: 'neighbourLaugh', hours: [0, 24], gap: [12, 34], gain: [0.15, 0.35], rate: [0.9, 1.1] },
  { sound: 'glass', hours: [0, 24], gap: [14, 40], gain: [0.12, 0.3], rate: [0.88, 1.12] },
  { sound: 'clatter', hours: [0, 24], gap: [18, 48], gain: [0.1, 0.25], rate: [0.88, 1.12] },
  { sound: 'till', hours: [0, 24], gap: [30, 90], gain: [0.1, 0.22], rate: [0.95, 1.05] },
];

/**
 * The Mend's waiting room: somebody talks or a trolley goes by, one or the
 * other every `murmurEvery`, talk three times in five.
 */
const MURMUR = MEND_SOUND.murmurEvery;
const MEND_LIFE: readonly ZoneScatter[] = [
  {
    sound: 'neighbourTalk',
    hours: [0, 24],
    gap: [MURMUR[0] / 0.6, MURMUR[1] / 0.6],
    gain: [0.5, 0.6],
    rate: [0.95, 1.05],
  },
  {
    sound: 'cart',
    hours: [0, 24],
    gap: [MURMUR[0] / 0.4, MURMUR[1] / 0.4],
    gain: [0.5, 0.6],
    rate: [0.95, 1.05],
  },
];

/* --------------------------------------------------------- the objects */

function objectAt(
  objects: readonly {
    readonly id: string;
    readonly kind: string;
    readonly x: number;
    readonly z: number;
  }[],
  kind: string,
): readonly { readonly id: string; readonly x: number; readonly z: number }[] {
  return objects.filter((object) => object.kind === kind);
}

/**
 * The home's own radio (D-S1): the calm bed that used to follow the player
 * everywhere now plays from the living room, and only at home. It fades as
 * you walk to the bedrooms and is gone on the landing.
 */
const LIVING = FLAT_3B.rooms.find((room) => room.id === 'living');
const HOME_RADIO: readonly ZoneEmitter[] =
  LIVING === undefined
    ? []
    : [
        {
          id: 'home-radio',
          sound: 'musicPlay',
          at: { x: (LIVING.x[0] + LIVING.x[1]) / 2, y: 1, z: LIVING.z[0] + 0.6 },
          cls: 'medium',
          loop: true,
          bus: 'music',
        },
      ];

/** The fridge: the one appliance that is always on, heard from the doorway. */
const FRIDGE: readonly ZoneEmitter[] = objectAt(FLAT_3B.objects, 'fridge').map((fridge) => ({
  id: `hum-${fridge.id}`,
  sound: 'fridgeHum',
  at: { x: fridge.x, y: 0.6, z: fridge.z },
  cls: 'tiny',
  gain: 2.2,
  loop: true,
}));

const FLAT_EMITTERS: readonly ZoneEmitter[] = [...HOME_RADIO, ...FRIDGE];

/** The balcony door stands open: on the balcony the street comes in. */
const BALCONY = FLAT_3B.rooms.find((room) => room.id === 'balcony');
const FLAT_PORTALS: readonly ZonePortal[] =
  BALCONY === undefined
    ? []
    : [{ id: 'flat-balcony', to: 'market-row', kind: 'openDoor', x: BALCONY.x, z: BALCONY.z }];

/**
 * The Mend: a monitor at each ward bed, each at its own slightly different
 * pace so three of them never lock into one rhythm, and the waiting room's
 * call chime at the reception desk.
 */
const MONITOR_PACE = [1, 1.07, 0.94] as const;
const MEND_EMITTERS: readonly ZoneEmitter[] = [
  ...objectAt(THE_MEND.objects, 'hospital-bed').map((bed, index): ZoneEmitter => ({
    id: `monitor-${bed.id}`,
    sound: 'monitorBeep',
    at: { x: bed.x, y: 1.1, z: bed.z },
    cls: 'small',
    gain: 0.8,
    pulse: {
      first: 0.4 + index * 0.53,
      every: [
        MEND_SOUND.beepEvery * (MONITOR_PACE[index % MONITOR_PACE.length] ?? 1),
        MEND_SOUND.beepEvery * (MONITOR_PACE[index % MONITOR_PACE.length] ?? 1),
      ],
    },
  })),
  ...objectAt(THE_MEND.objects, 'reception-desk').map((desk): ZoneEmitter => ({
    id: `chime-${desk.id}`,
    sound: 'callChime',
    at: { x: desk.x, y: 2.2, z: desk.z },
    cls: 'medium',
    gain: 1.1,
    pulse: { first: MEND_SOUND.chimeFirst, every: MEND_SOUND.chimeEvery },
  })),
];

/**
 * The machines in a room (Lane 29's `APPLIANCE_SOUND`): any object of a
 * listed kind hums at its own position, so a fan or a vending machine is
 * heard in any interior that holds one, with no wiring per place.
 */
function applianceEmitters(
  objects: readonly {
    readonly id: string;
    readonly kind: string;
    readonly x: number;
    readonly z: number;
  }[],
): readonly ZoneEmitter[] {
  return objects.flatMap((object) => {
    const voice = APPLIANCE_SOUND[object.kind];
    if (voice === undefined) return [];
    return [
      {
        id: `appliance-${object.id}`,
        sound: voice.sound,
        at: { x: object.x, y: 0.8, z: object.z },
        cls: voice.cls,
        loop: true,
        ...(voice.gain === undefined ? {} : { gain: voice.gain }),
      },
    ];
  });
}

/**
 * What every district out of doors shares (Lane 29): wind by the weather,
 * a downpour, and walla that stays mostly sparse (the founder's neat
 * streets). Each district adds its own day bed and its own night.
 */
const OPEN_AIR: readonly ZoneBed[] = [
  { sound: 'toneRain', gain: 1, drive: 'rain' },
  { sound: 'toneSnowHush', gain: 1, drive: 'snow' },
  { sound: 'toneDrips', gain: 0.6, weather: 'wet' },
  ...windBeds(0.8),
  ...wallaBeds('out', 0.7),
];

/** Market Row's own beds after dark, and the AC units on its warm afternoons. */
const ROW_AIR: readonly ZoneBed[] = [
  { sound: 'toneRowNight', gain: 1, phase: 'night' },
  { sound: 'acHum', gain: 0.35, hours: [11, 20], weather: 'dry' },
];

/** A district beyond the Row: its day bed, its own night, the open air. */
function district(
  id: SoundZoneId,
  day: readonly ZoneBed[],
  night: AudioLevelName,
  scatters: readonly ZoneScatter[],
): SoundZone {
  return {
    id,
    kind: 'district',
    beds: [...day, { sound: night, gain: 1, phase: 'night' }, ...OPEN_AIR],
    scatters,
  };
}

/**
 * Each brand category's own loops inside its venue (`BRAND_CATEGORY_BED`),
 * gated by an input the venue scene sets to 1 for its category, so a café
 * sounds like a café and a supermarket like a supermarket, on one zone.
 */
const BRAND_BEDS: readonly ZoneBed[] = [
  ...new Map(
    Object.values(BRAND_CATEGORY_BED)
      .flatMap((category) => category.own)
      .map((own) => [own.sound, own] as const),
  ).values(),
].map((own) => ({ sound: own.sound, gain: 1, input: `venue.${own.sound}` }));

/**
 * A tall shared space with people in it: footsteps on stone, a far laugh, a
 * trolley, a lift arriving somewhere above.
 */
const ATRIUM_LIFE: readonly ZoneScatter[] = [
  { sound: 'stepTileWalk', hours: [0, 24], gap: [5, 14], gain: [0.12, 0.28], rate: [0.85, 1.15] },
  { sound: 'neighbourLaugh', hours: [8, 23], gap: [20, 60], gain: [0.1, 0.24], rate: [0.9, 1.1] },
  { sound: 'cart', hours: [7, 22], gap: [30, 90], gain: [0.12, 0.26], rate: [0.92, 1.08] },
  { sound: 'liftDing', hours: [0, 24], gap: [25, 70], gain: [0.12, 0.3], rate: [0.97, 1.03] },
];

/**
 * Buildings that go up (LANES.md "Every building works"): a mall's atrium,
 * a tower's lobby, a hotel's lobby. Each has its own bed; the escalators
 * and lifts in them are emitters (`BUILDING_SOUND`), and the lift ride is
 * the shared crossing's own sound (`audio/crossing.ts`). The districts these
 * stand in are not built yet, so they hear the side street until a lane
 * names their own.
 */
const BUILDING_ZONES = {
  'mall-atrium': {
    id: 'mall-atrium',
    kind: 'interior',
    outside: 'market-row-side',
    insulation: 0.1,
    beds: [
      { sound: 'toneAtrium', gain: 1, hours: [8, 22] },
      ...wallaBeds('in', 0.6, [9, 21]),
      { sound: 'toneAtrium', gain: 0.35, hours: [22, 8] },
      { sound: 'toneVenueMusic', gain: 0.35, hours: [9, 21] },
    ],
    scatters: ATRIUM_LIFE,
    chime: 'callChime',
  },
  'tower-lobby': {
    id: 'tower-lobby',
    kind: 'interior',
    outside: 'market-row-side',
    insulation: 0.12,
    beds: [
      { sound: 'toneAtrium', gain: 0.7, hours: [7, 20] },
      { sound: 'toneAtrium', gain: 0.25, hours: [20, 7] },
      { sound: 'tonePipes', gain: 0.3 },
    ],
    scatters: ATRIUM_LIFE,
  },
  'hotel-lobby': {
    id: 'hotel-lobby',
    kind: 'interior',
    outside: 'market-row-side',
    insulation: 0.15,
    beds: [
      { sound: 'toneAtrium', gain: 0.5 },
      // The lobby's own music, from its speakers, low.
      { sound: 'toneVenueMusic', gain: 0.3 },
    ],
    scatters: ATRIUM_LIFE,
  },
} as const satisfies Readonly<Record<'mall-atrium' | 'tower-lobby' | 'hotel-lobby', SoundZone>>;

/** How a lane places a building's moving parts: one emitter each. */
export const BUILDING_SOUND = {
  /** An escalator: an area emitter along its length, active while it runs. */
  escalator: { sound: 'escalatorHum', cls: 'area', loop: true },
  /** A lift arriving at a landing the player is not riding: the ding, at the doors. */
  liftArrives: { sound: 'liftDing', cls: 'medium' },
  liftDoors: { sound: 'slideOpen', cls: 'medium' },
} as const satisfies Readonly<
  Record<
    string,
    { readonly sound: AudioLevelName; readonly cls: EmitterClass; readonly loop?: boolean }
  >
>;

/** A station's hall: feet on stone, rolling cases, a far laugh (TRAIN.md §9). */
const CONCOURSE_LIFE: readonly ZoneScatter[] = [
  {
    sound: 'stepTileWalk',
    hours: [5, 1],
    gap: [5, 12],
    gain: [0.12, 0.3],
    rate: [0.85, 1.15],
    drive: 'people',
  },
  { sound: 'cart', hours: [5, 1], gap: [18, 50], gain: [0.12, 0.28], rate: [0.9, 1.1] },
  { sound: 'neighbourLaugh', hours: [7, 23], gap: [30, 80], gain: [0.1, 0.22], rate: [0.9, 1.1] },
  { sound: 'keys', hours: [5, 1], gap: [40, 110], gain: [0.1, 0.2], rate: [0.92, 1.08] },
  // Shut for the night: a cleaner's trolley, the building ticking.
  { sound: 'cart', hours: [1, 5], gap: [60, 150], gain: [0.08, 0.16], rate: [0.9, 1.05] },
  { sound: 'creak', hours: [1, 5], gap: [40, 120], gain: [0.1, 0.2], rate: [0.9, 1.1] },
];

/** A platform: open at the ends, wind under the canopy, people waiting. */
const PLATFORM_LIFE: readonly ZoneScatter[] = [
  {
    sound: 'stepTileWalk',
    hours: [5, 1],
    gap: [8, 20],
    gain: [0.1, 0.24],
    rate: [0.85, 1.15],
    drive: 'people',
  },
  {
    sound: 'windGust',
    hours: [0, 24],
    gap: [20, 60],
    gain: [0.12, 0.3],
    rate: [0.9, 1.1],
    drive: 'wind',
  },
  { sound: 'bottle', hours: [20, 2], gap: [60, 160], gain: [0.08, 0.18], rate: [0.9, 1.1] },
];

/** In a carriage: somebody's bag, a laugh down the car, keys. */
const CABIN_LIFE: readonly ZoneScatter[] = [
  { sound: 'neighbourTalk', hours: [6, 24], gap: [25, 70], gain: [0.1, 0.22], rate: [0.9, 1.05] },
  { sound: 'keys', hours: [0, 24], gap: [40, 110], gain: [0.1, 0.2], rate: [0.92, 1.08] },
  { sound: 'zip', hours: [0, 24], gap: [50, 140], gain: [0.1, 0.2], rate: [0.92, 1.08] },
];

/**
 * The Tailway's stations (Lane 14, TRAIN.md §9). Lane 14 names them with
 * `useSoundZone` in the hall and on the platform. The trains themselves,
 * the board's flaps, the gates and the PA are events and emitters Lane 14
 * places; the stations' districts are not built yet, so they hear the side
 * street until a lane names their own.
 */
const STATION_ZONES = {
  'station-concourse': {
    id: 'station-concourse',
    kind: 'interior',
    outside: 'market-row-side',
    insulation: 0.15,
    beds: [
      { sound: 'toneAtrium', gain: 0.9, hours: [5, 1] },
      { sound: 'toneAtrium', gain: 0.3, hours: [1, 5] },
      ...wallaBeds('in', 0.8, [6, 23]),
    ],
    scatters: CONCOURSE_LIFE,
    chime: 'noticeChime',
  },
  'station-platform': {
    id: 'station-platform',
    kind: 'interior',
    outside: 'market-row-side',
    // Open at both ends: the city comes in.
    insulation: 0.7,
    beds: [{ sound: 'windLight', gain: 0.4 }, ...windBeds(1), ...wallaBeds('out', 0.4, [6, 23])],
    scatters: PLATFORM_LIFE,
    chime: 'noticeChime',
  },
  /**
   * Inside a carriage: the hum and the air always, the wheels following
   * the train's speed (`setSoundInput('train.speed', 0..1)` from Lane 14),
   * the next-stop chime as its announcement.
   */
  'train-cabin': {
    id: 'train-cabin',
    kind: 'interior',
    outside: 'market-row-side',
    insulation: 0.05,
    beds: [
      { sound: 'trainCabin', gain: 1 },
      { sound: 'trainRun', gain: 0.8, input: 'train.speed', inputDefault: 0.6 },
    ],
    scatters: CABIN_LIFE,
    chime: 'trainDoorChime',
  },
} as const satisfies Readonly<
  Record<'station-concourse' | 'station-platform' | 'train-cabin', SoundZone>
>;

/** The nightlife quarter and its clubs (Lane 13). Lanes name these zones with `useSoundZone`. */
const NIGHTLIFE_ZONES = {
  lampside: {
    id: 'lampside',
    kind: 'district',
    beds: [
      { sound: 'toneStreet', gain: 0.6, hours: [6, 20], drive: 'crowd' },
      { sound: 'toneNightCity', gain: 0.9, hours: [19, 7] },
      // The voices of the queues and the pavements: a room's murmur, outdoors.
      ...wallaBeds('out', 1, [19, 4]),
      ...windBeds(0.9),
      { sound: 'lampHum', gain: 0.5, hours: [20, 6] },
      // Lampside's own night street (Lane 29), under the queues and the clubs.
      { sound: 'toneLampsideNight', gain: 0.6, phase: 'night' },
      { sound: 'toneRain', gain: 1, drive: 'rain' },
      { sound: 'toneSnowHush', gain: 1, drive: 'snow' },
    ],
    scatters: LAMPSIDE_LIFE,
  },
  'deep-end': {
    id: 'deep-end',
    kind: 'interior',
    outside: 'lampside',
    insulation: 0.05,
    beds: [{ sound: 'toneVenue', gain: 0.8 }],
    scatters: CLUB_LIFE,
  },
  'thin-air': {
    id: 'thin-air',
    kind: 'interior',
    outside: 'lampside',
    // A roof terrace: the city is right there.
    insulation: 0.6,
    beds: [{ sound: 'toneVenue', gain: 0.5 }, { sound: 'toneBalcony', gain: 0.6 }, ...windBeds(1)],
    scatters: CLUB_LIFE,
  },
} as const satisfies Readonly<Record<'lampside' | 'deep-end' | 'thin-air', SoundZone>>;

/* ------------------------------------------------------------- the zones */

export const SOUND_ZONES: Readonly<Record<SoundZoneId, SoundZone>> = {
  /** Market Row itself: traffic, the stalls' murmur and the stalls' life. */
  'market-row': {
    id: 'market-row',
    kind: 'district',
    beds: [
      // The day: traffic and the stalls. It hands over to the night's own
      // bed between 21:00 and 22:00, and takes the street back at dawn.
      { sound: 'toneStreet', gain: 1, hours: [5, 22], drive: 'crowd' },
      { sound: 'toneMarket', gain: 0.6, drive: 'stalls' },
      // People talking, no words in it: as loud as the people near the ear.
      ...wallaBeds('out', 0.9, [6, 23]),
      ...windBeds(1),
      { sound: 'toneNightCity', gain: 1, hours: [21, 6] },
      { sound: 'lampHum', gain: 0.6, hours: [22, 5] },
      { sound: 'toneRain', gain: 1, drive: 'rain' },
      { sound: 'toneSnowHush', gain: 1, drive: 'snow' },
      { sound: 'toneBirdsong', gain: 0.35, hours: [5, 10], weather: 'dry' },
      { sound: 'toneCrickets', gain: 0.45, hours: [21, 5], weather: 'dry' },
      ...ROW_AIR,
      ...OPEN_AIR,
    ],
    scatters: [...MARKET_LIFE, ...NIGHT_STREET_LIFE],
  },
  /**
   * Out of doors off the Row: Fairlight Square, the forecourts, the shop
   * fronts. The street bed plays here too (it used to play only on the Row
   * itself), with the market a block away.
   */
  'market-row-side': {
    id: 'market-row-side',
    kind: 'district',
    beds: [
      { sound: 'toneStreet', gain: 1, hours: [5, 22], drive: 'crowd' },
      { sound: 'toneMarket', gain: 0.35, drive: 'stalls' },
      ...wallaBeds('out', 0.4, [6, 23]),
      ...windBeds(1),
      // The side streets' night is quieter than the Row's: the still air of
      // a square, with the city further off under it.
      { sound: 'toneNight', gain: 0.8, hours: [21, 6] },
      { sound: 'toneNightCity', gain: 0.55, hours: [21, 6] },
      { sound: 'toneRain', gain: 1, drive: 'rain' },
      { sound: 'toneSnowHush', gain: 1, drive: 'snow' },
      { sound: 'toneBirdsong', gain: 0.5, hours: [5, 10], weather: 'dry' },
      { sound: 'toneCrickets', gain: 0.6, hours: [20, 5], weather: 'dry' },
      ...ROW_AIR,
      ...OPEN_AIR,
    ],
    scatters: [...STREET_LIFE, ...NIGHT_STREET_LIFE],
  },
  /** Number 14's stairwell and landings: the building's own hum and pipes. */
  'number-14': {
    id: 'number-14',
    kind: 'interior',
    outside: 'market-row',
    insulation: 0.08,
    beds: [
      { sound: 'toneRoom', gain: 0.8 },
      { sound: 'tonePipes', gain: 0.5 },
      { sound: 'toneNextDoor', gain: 0.3, hours: [9, 23] },
      { sound: 'toneRainGlass', gain: 0.5, weather: 'wet' },
    ],
    scatters: STAIRWELL_LIFE,
  },
  /** Flat 3B: the room tone follows the raccoon from room to room. */
  'flat-3b': {
    id: 'flat-3b',
    kind: 'interior',
    outside: 'market-row',
    insulation: 0.15,
    beds: [
      { sound: 'toneRoom', gain: 1, input: 'room.toneRoom', inputDefault: 1 },
      { sound: 'toneKitchen', gain: 1, input: 'room.toneKitchen' },
      { sound: 'toneBathroom', gain: 1, input: 'room.toneBathroom' },
      { sound: 'toneBalcony', gain: 1, input: 'room.toneBalcony' },
      { sound: 'tonePipes', gain: 0.5 },
      { sound: 'toneNextDoor', gain: 0.45, hours: [9, 23] },
      { sound: 'toneRainGlass', gain: 0.8, weather: 'wet' },
      { sound: 'toneCrickets', gain: 0.35, hours: [21, 5], weather: 'dry' },
    ],
    scatters: FLAT_LIFE,
    emitters: [...FLAT_EMITTERS, ...applianceEmitters(FLAT_3B.objects)],
    portals: FLAT_PORTALS,
    reverbInput: 'reverb.bathroom',
  },
  /** A shop or a hall: the room, and whatever is playing in it. */
  venue: {
    id: 'venue',
    kind: 'interior',
    outside: 'market-row',
    insulation: 0.3,
    beds: [
      { sound: 'toneVenue', gain: 1 },
      { sound: 'toneVenueMusic', gain: 0.7 },
      // A room holds the street's crowd more closely: walla scaled up a little.
      ...wallaBeds('in', 0.8).map((bed) => ({ ...bed, share: 1.2 })),
      ...BRAND_BEDS,
    ],
    scatters: VENUE_LIFE,
  },
  /** The Mend: the ward's hush, the monitors at the beds, the call chime. */
  'the-mend': {
    id: 'the-mend',
    kind: 'interior',
    outside: 'market-row',
    insulation: 0.1,
    beds: [{ sound: 'toneWard', gain: 1 }],
    scatters: MEND_LIFE,
    emitters: [...MEND_EMITTERS, ...applianceEmitters(THE_MEND.objects)],
    chime: 'callChime',
  },
  /*
   * The districts beyond the Row (Lane 29). Each night is a different
   * recording; the day beds borrow the Row's street and the square's garden
   * until each district's own day is sourced (`SOUND-CATALOGUE.md` §2).
   */
  larkhill: district(
    'larkhill',
    [
      { sound: 'toneGarden', gain: 0.8, phase: 'day' },
      { sound: 'toneBirdsong', gain: 0.5, hours: [5, 10], weather: 'dry' },
    ],
    'toneLarkhillNight',
    STREET_LIFE,
  ),
  'old-lanes': district(
    'old-lanes',
    [{ sound: 'toneStreet', gain: 0.6, drive: 'crowd', phase: 'day' }],
    'toneOldLanesNight',
    STREET_LIFE,
  ),
  hillcrest: district(
    'hillcrest',
    [{ sound: 'toneGarden', gain: 0.7, phase: 'day' }],
    'toneHillcrestNight',
    STREET_LIFE,
  ),
  'tower-quay': district(
    'tower-quay',
    [{ sound: 'toneStreet', gain: 1, drive: 'crowd', phase: 'day' }],
    'toneTowerQuayNight',
    STREET_LIFE,
  ),
  'the-green': district(
    'the-green',
    [
      { sound: 'toneGarden', gain: 1, phase: 'day' },
      { sound: 'toneBirdsong', gain: 0.6, hours: [5, 10], weather: 'dry' },
    ],
    'toneGreenNight',
    STREET_LIFE,
  ),
  ...NIGHTLIFE_ZONES,
  ...BUILDING_ZONES,
  ...STATION_ZONES,
  /* The waterfront: waves, the lapping at the pier, gulls by day. Its night is the water itself. */
  waterfront: {
    id: 'waterfront',
    kind: 'district',
    beds: [
      { sound: 'toneWaves', gain: 1 },
      { sound: 'toneLapping', gain: 0.8 },
      { sound: 'toneStreet', gain: 0.3, drive: 'crowd', phase: 'day' },
      ...OPEN_AIR,
    ],
    scatters: [
      { sound: 'gulls', hours: [6, 20], gap: [20, 60], gain: [0.2, 0.5], rate: [0.9, 1.1] },
      ...STREET_LIFE,
    ],
  },
  /* The airport district: the apron's jets, quieter at night but never off. */
  'airport-edge': {
    id: 'airport-edge',
    kind: 'district',
    beds: [
      { sound: 'toneRunway', gain: 1, drive: 'crowd' },
      { sound: 'toneStreet', gain: 0.4, drive: 'crowd', phase: 'day' },
      ...OPEN_AIR,
    ],
    scatters: STREET_LIFE,
  },
  /* The Ring Road: traffic is the bed, and the night thins it. */
  'ring-road': {
    id: 'ring-road',
    kind: 'district',
    beds: [{ sound: 'toneRingRoad', gain: 1, drive: 'crowd' }, ...OPEN_AIR],
    scatters: STREET_LIFE,
  },
};

/** Where a running story's beat puts the ear (STORY-SOUND.md). */
export const STORY_SCENE_ZONE: Readonly<Record<AmbientScene, SoundZoneId>> = {
  flat: 'flat-3b',
  street: 'market-row-side',
  market: 'market-row',
  venue: 'venue',
};
