/**
 * Gull Point's harbour and the water round it (sea lead, 16 December 2026).
 *
 * The founder, 16 December: "in our seas I need more sea areas and boats and
 * ships real clean in the sea and the water looks clean real looks and like
 * real time". His still (`snow-ref-2.jpg`) is clear dark water under lamps,
 * gentle flow and the lamps drawn out in it. What this adds to the coastal
 * tram town (`apps/client/src/world/sea/harbour/`): a marina east of the
 * beach with moored sailing and motor boats on pontoons, fishing boats on
 * the mole, a ferry on its loop, a container ship crossing the horizon, a
 * lit pier at the west end, a small lighthouse on the mole head, a rock
 * breakwater and a harbour front with cafes, benches and lamps.
 *
 * Global: generic boat types, fictional names and our own registration
 * letters (GP for Gull Point); no flags, no country's livery, no landmark.
 * Every number is metres, seconds or sRGB hex; the sea is towards -z, the
 * still water is at `COAST_TOWN_SEA.level` and the promenade at y 0.15.
 */

/** The kinds of boat the harbour draws, each one built in `boatKit.ts`. */
export type BoatKind = 'sail' | 'motor' | 'fishing' | 'yacht' | 'speed' | 'jetski';

export interface BoatSpec {
  readonly kind: BoatKind;
  /** Length overall, beam and freeboard at the lowest point of the sheer. */
  readonly length: number;
  readonly beam: number;
  readonly freeboard: number;
  /** Below the waterline at the keel. */
  readonly draft: number;
  /** How far the sheer rises to the bow. */
  readonly sheerRise: number;
}

export const BOAT_SPECS: Readonly<Record<BoatKind, BoatSpec>> = {
  sail: { kind: 'sail', length: 9.2, beam: 3.0, freeboard: 0.95, draft: 0.55, sheerRise: 0.35 },
  motor: { kind: 'motor', length: 7.4, beam: 2.6, freeboard: 1.05, draft: 0.5, sheerRise: 0.45 },
  fishing: {
    kind: 'fishing',
    length: 11.5,
    beam: 3.9,
    freeboard: 1.35,
    draft: 0.9,
    sheerRise: 0.75,
  },
  /** A motor yacht: a glazed saloon, a flybridge under a hardtop, a swim platform. */
  yacht: { kind: 'yacht', length: 15.5, beam: 4.4, freeboard: 1.55, draft: 1.0, sheerRise: 0.55 },
  /** A speedboat: low and open, a console with its wheel, two seats and a bench, an outboard. */
  speed: { kind: 'speed', length: 6.4, beam: 2.35, freeboard: 0.78, draft: 0.35, sheerRise: 0.28 },
  /** A jet ski: a seat for two and the bars. */
  jetski: { kind: 'jetski', length: 3.2, beam: 1.2, freeboard: 0.5, draft: 0.22, sheerRise: 0.18 },
};

/** Of the pontoon's seaward berths, the share of each kind (the rest are sailing boats). */
export const BERTH_MIX = { yacht: 0.22, motor: 0.2, speed: 0.12 } as const;

/** Paint: topside colours a hull is painted in, the antifouling and the boot stripe. */
export const BOAT_PAINT = {
  /* White is still the commonest hull, but a marina is never all white (founder, 16 December). */
  topsides: [
    '#f3f1ea',
    '#f3f1ea',
    '#1f3550',
    '#2f7f8c',
    '#b8402f',
    '#e8dcc0',
    '#2d4a3a',
    '#3a3f47',
    '#7a1f2b',
    '#5b7fa3',
  ],
  fishingTopsides: ['#2b5d86', '#b8402f', '#2f6f5a', '#e8c547'],
  antifoul: '#7a2c25',
  stripe: '#1b2a3a',
  deck: '#d8c7a4',
  cabin: '#f4f2ec',
  glass: '#22303c',
  /** Lit windows at night. */
  windowGlow: '#ffbf73',
  mast: '#d9dde0',
  canvas: '#ecebe4',
  sailCover: '#2a5a8a',
  rope: '#c9b98f',
  /** Lettering on a light hull and on a dark one. */
  inkOnLight: '#1b2a3a',
  inkOnDark: '#f6f3ea',
  fender: '#2a5a8a',
  /** Seat cushions in the open boats. */
  seat: '#e9e2d0',
  wheelhouse: '#f1ede2',
  net: '#3a5f4f',
  buoy: '#e8692e',
} as const;

/**
 * Who owns each boat, painted under its name with the registration
 * (founder, 16 December: "some name like owner of the ship"). Our own
 * raccoon names, no real person.
 */
export const BOAT_OWNERS: readonly string[] = [
  'Mabel Ringtail',
  'Rocco Banks',
  'Juniper Hale',
  'Otis Marsh',
  'Pip and Rosa',
  'Wren Calloway',
  'Hugo Pebbles',
  'Nell Fairweather',
  'Basil Crumb',
  'Tilly and Sam',
  'Ezra Moss',
  'Clementine Ash',
  'Dot Larkin',
  'Milo and June',
  'Ivy Tidewell',
  'Gus Holloway',
];

/** The emblems a boat's plate can carry, drawn in `boatLettering.ts`. */
export const BOAT_EMBLEMS = [
  'gull',
  'star',
  'wave',
  'sun',
  'anchor',
  'shell',
  'pawprint',
  'moon',
] as const;
export type BoatEmblem = (typeof BOAT_EMBLEMS)[number];

/** A stable small number from a name, so a boat keeps its owner and emblem on every device. */
function nameHash(name: string): number {
  let h = 7;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) % 100003;
  return h;
}

export function boatOwner(name: string): string {
  return BOAT_OWNERS[nameHash(name) % BOAT_OWNERS.length] ?? 'Mabel Ringtail';
}

export function boatEmblem(name: string): BoatEmblem {
  return BOAT_EMBLEMS[Math.floor(nameHash(name) / 7) % BOAT_EMBLEMS.length] ?? 'gull';
}

/**
 * Fictional names, painted on both quarters over the registration. Our own,
 * raccoon-roommate flavoured, no person, ship or game named.
 */
export const BOAT_NAMES: readonly string[] = [
  'Rent Day',
  'Bin Night',
  'Lucky Crumbs',
  'Spare Key',
  'Shared Fridge',
  'Deposit Back',
  'Dish Duty',
  'Mabel Rose',
  'Morning Gull',
  'Quiet Wake',
  'Saltwater Sal',
  'Pebble',
  'Ringtail',
  'Sock Drawer',
  'Calm Kettle',
  'Late Checkout',
  'Second Helping',
  'Night Owl',
  'Tidy Habit',
  'Odd Socks',
  'Biscuit Tin',
  'Sunday Best',
  'Small Change',
  'Fair Weather',
  'Lazy Tuesday',
  'Snack Run',
  'Moonbeam',
  'Kettle On',
  'Half Shell',
  'Last Crumb',
  'Wobbly Table',
  'Good Neighbour',
];

/** The registration's letters: Gull Point's own port mark. */
export const BOAT_PORT_MARK = 'GP';

/** The harbour, laid out. */
export const HARBOUR = {
  /** The quay apron: a deck at promenade height over the sand, x and z, and its top. */
  apron: { fromX: 84, toX: 200, landZ: -17.4, quayZ: -46, topY: 0.15 },
  /** The mole: a quay arm from the apron out to the lighthouse, x and z. */
  mole: { fromX: 84, toX: 93, endZ: -122 },
  /** The breakwater, a rock mound: from its west end to the shore, x then z. */
  breakwater: { westX: 122, z: -130, eastX: 212, shoreZ: -46, width: 9, height: 2.2 },
  /** The lighthouse, on the mole head. */
  lighthouse: { x: 88.5, z: -117, height: 9.5, radius: 1.35, lanternY: 9.9 },
  /** The floating pontoon: its spine along x, and the fingers off it. */
  pontoon: {
    spineZ: -60,
    fromX: 98,
    toX: 196,
    width: 2.2,
    fingerEvery: 6.6,
    fingerSeaward: 10,
    fingerLandward: 7.5,
    fingerWidth: 1.0,
    /** The gangway down from the apron to the spine, x. */
    gangwayX: 140,
    topAboveWater: 0.42,
  },
  /** How many berths are taken, of those the fingers make. */
  berthShare: 0.86,
  /** The fishing boats along the mole's inner face, z of each. */
  fishingBerthsZ: [-70, -86, -102],
  /** The cafes along the apron, x of each kiosk's centre, set back from the quay. */
  cafesX: [104, 128, 166],
  cafeZ: -24.5,
  /** Lamps along the quay edge, every this many metres. */
  quayLampEvery: 14,
  /** Granite outcrops at the shore beyond the beach, each a centre x and z, its length along the shore and how many rocks. */
  outcrops: [
    { x: -262, z: -46, length: 46, rocks: 26 },
    { x: -305, z: -52, length: 30, rocks: 16 },
    { x: 250, z: -44, length: 60, rocks: 30 },
  ],
  /** A calm-water rectangle the surf never reaches: min x, min z, max x, max z, and its soft edge. */
  calm: { minX: 82, minZ: -132, maxX: 214, maxZ: -40, edge: 12 },
  colours: {
    stone: '#b9b2a4',
    stoneDark: '#8c867b',
    quayEdge: '#d7d1c4',
    timber: '#8a6a4c',
    timberDark: '#5e4a38',
    pontoon: '#c9c3b6',
    float: '#3e4550',
    rock: '#7b7872',
    rockBrown: '#7a6552',
    rockWet: '#3f3c38',
    bollard: '#2b2f36',
    rail: '#e9e6de',
    lamp: '#2b2f36',
    lampGlow: '#ffd59a',
    lighthouseWhite: '#f2efe6',
    lighthouseBand: '#2f6f8f',
    lanternGlass: '#fff1c8',
    /** The quayside cafes' awnings and their furniture. */
    awnings: ['#2f6f8f', '#e0533f', '#f5b427'],
    cafeWall: '#f1e9da',
    table: '#e9e6de',
    chair: '#3f5a73',
    bench: '#8a6a4c',
    life: '#e8692e',
    rope: '#c9b98f',
    net: '#3a5f4f',
    crate: '#4f7a9a',
    puddle: '#2a2f36',
    chandlery: '#2f6f5a',
  },
  /** The chandlery on the apron by the mole: rope, paint and bits for boats. Our own name. */
  chandlery: { x: 94, z: -23, name: 'The Knot Shop' },
  /** The cafes' boards: our own names, no brands. */
  cafeNames: ['Tide & Toast', 'The Rope Locker', 'Harbour Scoops'],
} as const;

/** The pier at the beach's west end, with its lit head. */
export const PIER = {
  x: -170,
  width: 4.2,
  /** From the seawall's foot out to its head. */
  fromZ: -17.4,
  toZ: -150,
  deckY: 0.6,
  pileEvery: 6,
  lampEvery: 12,
  /** The head: a wider platform with a shelter and a ring of lamps. */
  head: { width: 14, depth: 14 },
} as const;

/** The ferry: one boat on a closed loop between the mole and the island. */
export const FERRY = {
  name: 'Island Hopper',
  registration: 'GP 1',
  length: 34,
  beam: 9,
  freeboard: 2.2,
  draft: 1.6,
  /** Metres a second along its loop. */
  speed: 6.5,
  /** The loop's control points, x and z: out past the mole and round to the west. */
  route: [
    [70, -112],
    [52, -230],
    [-40, -420],
    [-210, -560],
    [-330, -520],
    [-300, -380],
    [-150, -250],
    [10, -150],
  ],
  hull: '#f3f1ea',
  band: '#2f6f8f',
  /** People riding on its upper deck, a low tier. */
  riders: 10,
} as const;

/** The ship on the horizon: a container ship moving slowly across. */
export const HORIZON_SHIP = {
  name: 'Ocean Neighbour',
  registration: 'GP 7001',
  length: 190,
  beam: 30,
  /** Out from the shore, metres, and the x run it crosses. */
  z: -1250,
  fromX: -1600,
  toX: 1600,
  speed: 3.2,
  /** Metres along its run at the clock's zero: puts it under the sunset from the pier. */
  phase: 1446,
  hull: '#2b3440',
  boot: '#7a2c25',
  bridge: '#f1ede2',
  /** Container colours: our own spread of plain paints, no liveries. */
  containers: ['#b8402f', '#2f6f8f', '#e8c547', '#3f7a5a', '#d9d4c8', '#8c4f9a', '#c76a2e'],
} as const;

/** Fishing boats working offshore, each on its own slow loop round a centre. */
export const OFFSHORE_FISHING = [
  { name: 'Biscuit Tin', registration: 'GP 47', centre: [-60, -330], radius: 120, period: 520 },
  { name: 'Snack Run', registration: 'GP 52', centre: [260, -420], radius: 90, period: 460 },
] as const;

/**
 * Pleasure craft under way off the beach: speedboats and jet skis, each
 * with a couple aboard, on fast loops (centre x and z, radii, seconds a lap).
 */
export const PLEASURE_CRAFT = [
  {
    kind: 'speed',
    name: 'Date Night',
    registration: 'GP 318',
    paint: '#b8402f',
    centre: [-40, -150],
    radius: [70, 38],
    period: 46,
  },
  {
    kind: 'speed',
    name: 'Weekend Plans',
    registration: 'GP 342',
    paint: '#f3f1ea',
    centre: [190, -230],
    radius: [90, 45],
    period: 58,
  },
  {
    kind: 'jetski',
    name: 'Splash Pad',
    registration: 'GP 901',
    paint: '#e8c547',
    centre: [-120, -110],
    radius: [40, 22],
    period: 30,
  },
  {
    kind: 'jetski',
    name: 'Zoom Zoom',
    registration: 'GP 907',
    paint: '#2f7f8c',
    centre: [60, -105],
    radius: [34, 18],
    period: 27,
  },
] as const;

/**
 * The lines the big ships sail for: our own fictional companies, their
 * colours and the name each paints big on its hull and its funnel mark.
 */
export const SHIPPING_LINES = {
  ferry: {
    company: 'Ringtail Ferries',
    owner: 'Owner: Ada Moreau',
    colour: '#2f6f8f',
    ink: '#f6f3ea',
  },
  cruise: {
    company: 'Lantern Bay Cruises',
    owner: 'Owner: Theo Okafor',
    colour: '#1f3550',
    ink: '#e9b23a',
  },
  cargo: {
    company: 'Kettleby Freight',
    owner: 'Owner: Rosa Lindqvist',
    colour: '#b8402f',
    ink: '#f6f3ea',
  },
} as const;

/** The cruise ship, crossing nearer than the cargo ship, the other way. */
export const CRUISE_SHIP = {
  name: 'Evening Star',
  registration: 'GP 9001',
  length: 210,
  beam: 30,
  z: -880,
  fromX: 1500,
  toX: -1500,
  speed: 2.6,
  phase: 1900,
  hull: '#f4f2ec',
  decks: 7,
} as const;

/**
 * The staged boarding (founder, 16 December: "make some character enter the
 * boat and start driving"): a couple walk from the quay down the gangway
 * and along the pontoon, step into a speedboat, take the helm and drive out
 * of the harbour on a loop, come back, step off and walk home. Seconds.
 */
export const BOARDING = {
  name: 'Lucky Crumbs',
  registration: 'GP 214',
  paint: '#1f3550',
  /** The berth by the gangway, seaward of the spine, x. */
  berthX: 140.9,
  walkSpeed: 1.25,
  driveSpeed: 8.5,
  /** Seconds sitting at the helm before the engine goes, and after it stops. */
  settle: 4,
  /** Seconds the couple stand on the quay before walking down again. */
  ashore: 8,
  /** Where they come from on the quay, x and z. */
  from: [139, -30],
  /** The run out of the harbour and back, x and z, berth to berth. */
  route: [
    [140.9, -74],
    [136, -92],
    [112, -114],
    [106, -146],
    [70, -215],
    [0, -250],
    [-30, -300],
    [40, -330],
    [110, -270],
    [114, -160],
    [110, -118],
    [132, -96],
    [140.9, -80],
  ],
} as const;

/** The wake every moving boat leaves, and how the water carries it. */
export const SEA_WAKE = {
  /** Up to this many boats leave wakes at once. */
  max: 8,
  /** The Kelvin wedge's half-angle, as its tangent (19.5 degrees). */
  wedge: 0.354,
  /** Trail length, in boat lengths. */
  trailLengths: 9,
  /** How white the turbulent centre and the arms are. */
  centre: 0.85,
  arms: 0.5,
} as const;

/**
 * The water in the founder's lit-river still (`snow-ref-2.jpg`): dark and
 * clear with depth, lamps drawn out in long broken streaks toward the eye.
 */
export const SEA_HARBOUR_WATER = {
  /** The basin's water reads as at least this deep, metres: dark right up to the quay. */
  basinDepth: 9,
  /** How much darker the basin's own colour is than the open sea's. */
  basinDarken: 0.42,
  /** How much of the open sea's ripple the basin keeps out: glassy, with the lamps drawn long in it. */
  basinStill: 0.76,
  /** A lamp streak: how tight across, how long along, and how it fades with distance. */
  streakAcross: 14000,
  streakAlong: 5,
  streakFalloff: 0.045,
  /** A lamp's share of light in the water: enough to draw it out, never a blown sheet. */
  streakStrength: 0.9,
  /** How much tighter a lamp's round glow in the water is than the open sea's: columns, not a pool. */
  lobeTighten: 6,
} as const;

/** Rain on the water: rings, their size and rate. */
export const SEA_RAIN = {
  /** Rings per square metre, as cells across a metre. */
  cellsPerMetre: 2.4,
  /** How fast a ring grows and fades, cycles a second. */
  rate: 1.15,
  /** How much a ring tilts the surface. */
  strength: 0.55,
  /** Beyond this many metres the rings are left to the haze. */
  reach: 45,
} as const;

/**
 * A wet sky over the coast: what rain does to the coastal sky state
 * (`seaSkyAt(hours, wet)`), blended in by the wetness 0 to 1.
 */
export const SEA_WET = {
  zenith: '#6f7983',
  horizon: '#a7adb2',
  glow: '#b5b2aa',
  cloudLit: '#9aa1a8',
  cloudShade: '#5c636b',
  cloudCover: 1,
  /** The sun's light under cloud, as a share. */
  keyScale: 0.32,
  fillScale: 0.9,
  haze: 2.1,
  waterDeep: '#1f3440',
  waterShallow: '#3d6a6e',
} as const;

/** The harbour's sound: where the beds sit and how loud, mixed by the engine's distance. */
export const HARBOUR_SOUND = {
  /** Creaking hulls and rope over the marina, a box emitter's height. */
  creakHeight: 1.2,
  /** Halyards ticking on masts, a pulse every so many seconds. */
  halyardEvery: [2.5, 6] as const,
  /** Gulls over the harbour, a pulse every so many seconds. */
  gullsEvery: [9, 22] as const,
  /** The ferry's horn as it leaves the berth, a pulse every so many seconds. */
  hornEvery: [70, 110] as const,
} as const;

/** Where the coast's beds sit, as floor boxes the engine hears from their nearest edge. */
export const BEACH_SOUND_BOXES = {
  /** The surf along the open beach, west of the harbour. */
  surf: { x: [-320, 82], z: [-50, -40] },
  /** The quay's foot and the basin's walls. */
  quay: { x: [84, 212], z: [-62, -44] },
  /** Under the pier, its length. */
  pier: { x: [-173, -167], z: [-157, -40] },
  /** Over the pontoons and the moored boats. */
  marina: { x: [96, 198], z: [-74, -48] },
} as const;
