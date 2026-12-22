/**
 * The destination registry: the one list of places a player can look up,
 * filter, search and travel to. The map and the world both read it.
 *
 * It holds **map facts only**. A place's name, line, position, size, status
 * and arrival live in `city/places.ts` (`SEED_PLACES`) and are never copied
 * here; an entry points at its place by id and adds what the map needs on top:
 * what the place is for, how prominent it is, whether its hours come from a
 * venue, what you can do there, and the words a player might search with.
 *
 * The join (place → district, city point, door, hours, transport that reaches
 * it) and every distance and time are worked out in
 * `packages/sim/src/navigation`, which fails its tests on any mismatch: an
 * entry with no place behind it, a place that must be listed and is not, a
 * venue whose hours the entry ignores. The contract for other lanes is
 * `docs/design/MAP.md`.
 *
 * Directive §18 (14 December): "Do not maintain two separate lists of
 * fictional locations that disagree with each other." This file replaces the
 * Gate 1 list that used to live here, `world.ts`'s unused `worldMapSource`,
 * the per-place purpose table in `city/purpose.ts`, and the Kerb's own copy of
 * its destinations.
 */

import type { PlacePurposeId } from './city/purpose.js';
import { HOME_DESTINATIONS } from './homes/places.js';
import { LANDLORD_DESTINATIONS } from './landlord/places.js';
import {
  AIRPORT,
  AIRPORT_DISTRICT,
  CLOTHING_STALL,
  CORNER_SHOP,
  DEALER,
  FORKYARD_PLACE,
  GLASSWHARF,
  GLASSWHARF_DISTRICT,
  GROCER,
  HARDWARE_STALL,
  HOME_UNIT,
  HOSPITAL,
  KEYTURN_PLACE,
  LAMPSIDE,
  MARKET_BUILDING,
  SECOND_CITY,
  SEED_CITY,
  SEED_DISTRICT,
  SHORT_LEASE_SHOWROOM_PLACE,
  SHOWROOM,
  SOCIAL_VENUE,
  SQUARE_BLOCK,
  THE_GREEN,
} from './city/places.js';
import {
  RIVERSIDE_DISTRICTS,
  districtPlot,
  type DistrictCharacter,
} from './city/riverside-layout.js';
import { MERIDIAN_SQUARE, QUAY_WALK } from './districts/kit/towerQuay.js';

/**
 * Which zoom level a destination first shows at.
 *
 * `landmark`: on the city view, the handful of places a player navigates by.
 * `major`: on the district view, alongside the landmarks.
 * `local`: only on the local view, where every business on the street is drawn.
 * Clustering and contextual visibility follow from this one field, so the map
 * is never "hundreds of confusing icons" (directive §9A).
 */
export type DestinationProminence = 'landmark' | 'major' | 'local';

/**
 * Where a destination's opening hours come from.
 *
 * `venue`: the venue trading at the place (`city/venues.ts` `VENUES`); the
 * navigation join reads them and its test fails if no venue trades there.
 * `always`: the place never shuts — a home, a square, the Mend's front desk.
 */
export type DestinationHoursSource = 'venue' | 'always';

/**
 * Where a destination stands in the world's life, as the map shows it.
 *
 * `open`: built, and somewhere a player can go now. `built`: built and drawn,
 * but nothing takes a player there yet. `planned`: on the map, named, not yet
 * built (the place is `listed`). `locked`: built, and shut to the player (a
 * neighbour's flat, or a place a story or a level has not opened yet).
 * Derived from the place by the navigation join; an entry overrides it only
 * to lock a place the world has built.
 */
export type DestinationStage = 'open' | 'built' | 'planned' | 'locked';

export interface DestinationEntry {
  /** The `SEED_PLACES` id this entry describes. Never a place of its own. */
  readonly place: string;
  /** What a player goes there to do. Sets the filter, the mark and the reward. */
  readonly purpose: PlacePurposeId;
  /**
   * The icon id, when the purpose's own mark is not specific enough: the
   * market hall and the grocer both sell food, and they must not wear the
   * same mark (directive §8, "do not display the same generic shop icon").
   */
  readonly mark?: string;
  readonly prominence: DestinationProminence;
  readonly hours: DestinationHoursSource;
  /** What you can do there. At most four, four words each, all real today. */
  readonly activities: readonly string[];
  /** Other words a player might search with. Lower case. */
  readonly keywords: readonly string[];
  /** Only to lock a built place; everything else is derived (`DestinationStage`). */
  readonly stage?: 'locked';
}

/** What a player might type to find each kind of district. */
const DISTRICT_KEYWORDS: Readonly<Record<DistrictCharacter, readonly string[]>> = {
  'high-street': ['shops', 'high street'],
  'transport-hub': ['station', 'trains', 'buses', 'central'],
  'towers-and-plazas': ['towers', 'offices', 'plaza', 'quay'],
  nightlife: ['nightlife', 'clubs', 'bars'],
  'pedestrian-retail': ['shopping', 'cafes', 'walk'],
  'old-town': ['old town', 'lanes', 'river'],
  'park-and-lake': ['park', 'lake'],
  waterfront: ['harbour', 'beach', 'ferry', 'pier'],
  'family-homes': ['houses', 'homes', 'family'],
  'hillside-homes': ['homes', 'hill', 'views'],
  'gated-villas': ['villas', 'estate', 'pools'],
  airport: ['airport', 'flights', 'planes'],
};

/**
 * Every district the layout lists and nobody has built yet: named on the map,
 * never offered. Built districts (Market Row, Airport Edge) have their own
 * entries below.
 */
const LAID_OUT_DISTRICTS: readonly DestinationEntry[] = RIVERSIDE_DISTRICTS.filter(
  (plot) => plot.status === 'listed' && ![LAMPSIDE, THE_GREEN].includes(`${SEED_CITY}/${plot.id}`),
).map((plot) => ({
  place: `${SEED_CITY}/${plot.id}`,
  purpose: 'area',
  mark: 'district',
  prominence: 'landmark',
  hours: 'always',
  activities: [],
  keywords: ['district', ...DISTRICT_KEYWORDS[plot.character]],
}));

/** Tower Quay, its square and its quay walk, from the day its plot opens; until then it is laid out above. */
const TOWER_QUAY_OPEN: readonly DestinationEntry[] =
  districtPlot('tower-quay')?.status !== 'open'
    ? []
    : [
        {
          place: `${SEED_CITY}/tower-quay`,
          purpose: 'area',
          mark: 'district',
          prominence: 'landmark',
          hours: 'always',
          activities: ['Walk the quay', 'Meet at the clock', 'Window-shop the arcades'],
          keywords: ['district', 'towers', 'offices', 'plaza', 'river', 'quay'],
        },
        {
          place: MERIDIAN_SQUARE,
          purpose: 'green',
          prominence: 'landmark',
          hours: 'always',
          activities: ['Check the clock', 'Coffee at the kiosk', 'Sit under the trees'],
          keywords: ['square', 'plaza', 'clock', 'coffee', 'towers'],
        },
        {
          place: QUAY_WALK,
          purpose: 'green',
          prominence: 'major',
          hours: 'always',
          activities: ['Look across the river', 'Sit by the water'],
          keywords: ['river', 'quay', 'walk', 'benches', 'view'],
        },
      ];

export const DESTINATIONS: readonly DestinationEntry[] = [
  /* Areas: the city, its districts and the next city. Opened, not visited. */
  {
    place: SEED_CITY,
    purpose: 'area',
    mark: 'city',
    prominence: 'landmark',
    hours: 'always',
    activities: [],
    keywords: ['city', 'riverside'],
  },
  {
    place: SEED_DISTRICT,
    purpose: 'area',
    mark: 'district',
    prominence: 'landmark',
    hours: 'always',
    activities: [],
    keywords: ['district', 'shops', 'high street'],
  },
  ...TOWER_QUAY_OPEN,
  {
    place: LAMPSIDE,
    purpose: 'area',
    mark: 'district',
    prominence: 'landmark',
    hours: 'always',
    activities: [],
    keywords: ['district', 'nightlife', 'clubs', 'bars'],
  },
  {
    place: THE_GREEN,
    purpose: 'area',
    mark: 'district',
    prominence: 'landmark',
    hours: 'always',
    activities: ['Walk round the lake', 'Watch the ducks'],
    keywords: ['district', 'park', 'lake'],
  },
  ...LAID_OUT_DISTRICTS,
  /* The airport district (Lane 1): the terminal is a place inside it. */
  {
    place: AIRPORT_DISTRICT,
    purpose: 'area',
    mark: 'district',
    prominence: 'landmark',
    hours: 'always',
    activities: [],
    keywords: ['district', 'airport', 'flights', 'terminal'],
  },
  /* Glasswharf (Lane 11): the plaza complex, reached by a journey like the airport. */
  {
    place: GLASSWHARF_DISTRICT,
    purpose: 'area',
    mark: 'district',
    prominence: 'landmark',
    hours: 'always',
    activities: [],
    keywords: ['district', 'mall', 'plaza', 'shops', 'food court'],
  },
  {
    place: GLASSWHARF,
    purpose: 'goods',
    prominence: 'major',
    hours: 'always',
    activities: ['Look at the fronts', 'Sit by the water'],
    keywords: ['plaza', 'mall', 'shops', 'glasswharf'],
  },
  {
    place: FORKYARD_PLACE,
    purpose: 'food',
    prominence: 'major',
    /* Each counter keeps its brand's hours; the hall itself never shuts. */
    hours: 'always',
    activities: ['Order at a counter', 'Find a seat'],
    keywords: ['food court', 'food', 'lunch', 'coffee', 'chicken', 'burger', 'pizza'],
  },
  {
    place: KEYTURN_PLACE,
    purpose: 'wheels',
    prominence: 'local',
    hours: 'always',
    activities: ['Walk the showroom'],
    keywords: ['cars', 'showroom', 'dealer', 'keyturn'],
  },
  {
    place: SHORT_LEASE_SHOWROOM_PLACE,
    purpose: 'wheels',
    prominence: 'local',
    hours: 'always',
    activities: ['Walk the showroom'],
    keywords: ['bikes', 'scooters', 'showroom', 'dealer'],
  },
  {
    place: SECOND_CITY,
    purpose: 'area',
    mark: 'city',
    prominence: 'landmark',
    hours: 'always',
    activities: [],
    keywords: ['city', 'coast', 'ferry', 'docks'],
  },
  /* Home. */
  {
    place: HOME_UNIT,
    purpose: 'home',
    prominence: 'landmark',
    hours: 'always',
    activities: ['Sleep', 'Cook', 'Pay the rent'],
    keywords: ['home', 'flat', 'apartment'],
  },
  /* Market Row's shops. */
  {
    place: MARKET_BUILDING,
    purpose: 'food',
    mark: 'market',
    prominence: 'landmark',
    hours: 'venue',
    activities: ['Buy food cheap', 'Compare prices'],
    keywords: ['market', 'food', 'groceries'],
  },
  {
    place: GROCER,
    purpose: 'food',
    prominence: 'major',
    hours: 'venue',
    activities: ['Buy food'],
    keywords: ['grocer', 'groceries', 'vegetables', 'food'],
  },
  {
    place: CORNER_SHOP,
    purpose: 'goods',
    prominence: 'local',
    hours: 'venue',
    activities: ['Buy odds and ends'],
    keywords: ['corner shop', 'convenience', 'late', 'snacks'],
  },
  {
    place: CLOTHING_STALL,
    purpose: 'clothes',
    prominence: 'local',
    hours: 'venue',
    activities: ['Buy clothes'],
    keywords: ['clothes', 'fashion', 'second hand'],
  },
  {
    place: HARDWARE_STALL,
    purpose: 'tools',
    prominence: 'local',
    hours: 'venue',
    activities: ['Buy tools and fixes'],
    keywords: ['hardware', 'tools', 'diy'],
  },
  {
    place: SHOWROOM,
    purpose: 'homeware',
    prominence: 'major',
    hours: 'venue',
    activities: ['Buy furniture'],
    keywords: ['furniture', 'homeware', 'sofa', 'lamp'],
  },
  {
    place: DEALER,
    purpose: 'wheels',
    prominence: 'major',
    hours: 'venue',
    activities: ['Buy a vehicle'],
    keywords: ['vehicles', 'car', 'bike', 'bicycle', 'dealer'],
  },
  /* Travel out of the city. */
  {
    place: AIRPORT,
    purpose: 'travel',
    prominence: 'landmark',
    /* The terminal never shuts; each flight keeps its own times (content/flight). */
    hours: 'always',
    activities: ['Check in', 'Drop a bag', 'Catch a flight'],
    keywords: ['airport', 'flight', 'plane', 'terminal', 'check in', 'gate'],
  },
  /* Services, health and going out. */
  {
    place: HOSPITAL,
    purpose: 'care',
    prominence: 'landmark',
    /* The pharmacy keeps shop hours; the front desk never shuts. */
    hours: 'always',
    activities: ['See the nurse', 'Pharmacy', 'Rest on the ward'],
    keywords: ['hospital', 'doctor', 'nurse', 'health', 'pharmacy', 'clinic'],
  },
  {
    place: SQUARE_BLOCK,
    purpose: 'green',
    prominence: 'landmark',
    hours: 'always',
    activities: ['Sit by the water', 'Watch the bandstand'],
    keywords: ['square', 'park', 'benches', 'fountain'],
  },
  {
    place: SOCIAL_VENUE,
    purpose: 'night',
    prominence: 'major',
    /* No hours in its data yet: it never shuts today (Lane 13 owns the rebuild). */
    hours: 'always',
    activities: ['Have a drink', 'Play pool'],
    keywords: ['bar', 'pub', 'pool', 'drinks', 'night out'],
  },
  /* The showcase homes, Lane 26: `homes/places.ts`. */
  ...HOME_DESTINATIONS,
  ...LANDLORD_DESTINATIONS,
];

const BY_PLACE: ReadonlyMap<string, DestinationEntry> = new Map(
  DESTINATIONS.map((entry) => [entry.place, entry]),
);

/** The registry entry for a place, when it has one. */
export function destinationEntryAt(place: string): DestinationEntry | undefined {
  return BY_PLACE.get(place);
}
