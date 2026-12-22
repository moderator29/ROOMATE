/**
 * Towers: how tall the city stands, as data.
 *
 * The founder's references are cities, and the street was a small town:
 * nothing rose above the sixth storey (`docs/design/CITY-LEVEL.md`). These
 * numbers grow a tower out of the core of a street block, set back behind
 * the frontage that becomes its podium, and a ring of skyscrapers past the
 * district's edge. The generator is `packages/world/src/district/towers.ts`;
 * the facades are drawn from `TOWER_FACADES` in the client.
 */

/** The facade families. Each is one material, so one draw call for all of them. */
export type TowerFacade =
  'curtain' | 'stone' | 'residential' | 'fins' | 'shopfront' | 'stoneglass' | 'diagrid';

/** What stands on the roof. */
export type TowerCrown = 'plant' | 'mast' | 'band' | 'fins' | 'spire' | 'lantern' | 'stepped';

export interface TowerRule {
  /** Share of street blocks that grow a tower from their core, 0 to 1. */
  readonly share: number;
  /** Storeys, inclusive. */
  readonly minFloors: number;
  readonly maxFloors: number;
  /** One storey, metres. */
  readonly storey: number;
  /** How far the tower stands back from every street edge of its block, metres. */
  readonly setback: number;
  /** The smallest footprint side worth building, metres. */
  readonly minSide: number;
  /** Facade families and how often each is rolled. */
  readonly facades: readonly { readonly facade: TowerFacade; readonly weight: number }[];
  /** Tints multiplied over the facade's own colour, one per tower. */
  readonly tints: readonly string[];
  /** Share of towers with cut corners, and the cut as a share of the narrow side. */
  readonly chamfer: { readonly share: number; readonly min: number; readonly max: number };
  /** Crowns and how often each is rolled: every tower's top differs from its neighbour's. */
  readonly crowns: readonly { readonly crown: TowerCrown; readonly weight: number }[];
  /** The tallest tower of the district becomes this family: the hero. */
  readonly hero: TowerFacade;
  /** Height of a tower's lit lobby at the pavement, metres. */
  readonly lobby: number;
}

/**
 * Downtown: Market Row and the blocks around it.
 *
 * Twenty to forty-four storeys is 70 to 150 metres, the band the founder's
 * street frames sit in; the tallest of the ring beyond go to 230. Seven
 * metres of setback keeps the tower's face behind the shops' fronts, so
 * from the pavement the frontage reads as a podium and the tower climbs
 * behind it, which is `ref-retail-street-towers-dusk.jpg` in one rule.
 */
export const DOWNTOWN_TOWERS: TowerRule = {
  share: 0.85,
  minFloors: 18,
  maxFloors: 44,
  storey: 3.5,
  setback: 7,
  minSide: 12,
  /*
   * Glass and stone-and-glass only: the founder's towers are curtain walls
   * and ornate stone with glass (refs 01, 05, 08, 12 of 15 December). The
   * punched-window families stay on the street wall, below the towers.
   */
  facades: [
    { facade: 'curtain', weight: 4 },
    { facade: 'stoneglass', weight: 3 },
    { facade: 'fins', weight: 2 },
  ],
  tints: ['#ffffff', '#f2ece2', '#e6eef2', '#efe6da', '#dfe6e4', '#f6efe6'],
  chamfer: { share: 0.45, min: 0.1, max: 0.2 },
  crowns: [
    { crown: 'spire', weight: 3 },
    { crown: 'lantern', weight: 3 },
    { crown: 'stepped', weight: 3 },
    { crown: 'band', weight: 2 },
    { crown: 'fins', weight: 1 },
    { crown: 'mast', weight: 1 },
  ],
  hero: 'diagrid',
  lobby: 6,
};

/**
 * Tower rules by name. A district names its rule rather than carrying it,
 * so a district's data stays a few kilobytes however rich the rule grows.
 */
export const TOWER_RULES = {
  downtown: DOWNTOWN_TOWERS,
} as const satisfies Readonly<Record<string, TowerRule>>;

export type TowerRuleId = keyof typeof TOWER_RULES;

/**
 * The ring of skyscrapers past the district (`QUALITY-BAR.md` rule 4: every
 * view ends in a city). Taller the further out, the tallest few well over
 * two hundred metres, and dense enough that every street ends in towers.
 */
export const SKYLINE_TOWERS = {
  /** Metres past the district's edge. */
  inner: 45,
  outer: 380,
  count: 240,
  minHeight: 40,
  maxHeight: 175,
  /** Share that are landmark-tall, and how tall those go. */
  tallShare: 0.16,
  tallMax: 235,
  minWidth: 14,
  maxWidth: 40,
  storey: 3.5,
  seed: 'riverside-skyline-02',
  /** The ring is glass and stone-and-glass, with a diagrid landmark here and there. */
  facades: [
    { facade: 'curtain', weight: 5 },
    { facade: 'stoneglass', weight: 3 },
    { facade: 'fins', weight: 2 },
    { facade: 'diagrid', weight: 0.6 },
    /* Homes among the offices: balconies and a smaller window grid (16 December). */
    { facade: 'residential', weight: 1.4 },
  ],
} as const;

/**
 * One facade family, in metres and colours. The client paints its maps from
 * these, so a facade's look is tuned here and never in the renderer.
 */
export interface TowerFacadeDef {
  /** One bay across, metres. */
  readonly bay: number;
  /** Bays and storeys in one painted tile; the tile repeats over the face. */
  readonly bays: number;
  readonly storeys: number;
  /** Share of a bay that is glass, across and up. */
  readonly glassWide: number;
  readonly glassTall: number;
  /** The wall, the frame and the glass, sRGB. */
  readonly wall: string;
  readonly frame: string;
  readonly glass: string;
  /** How mirror-like the glass is, 0 to 1. Curtain walls reflect the sky. */
  readonly glassMetal: number;
  readonly glassRough: number;
  readonly wallRough: number;
  /** A slab edge band at each floor, metres tall; 0 for none. */
  readonly slab: number;
  /** A balcony rail band at each floor: residential towers. */
  readonly balcony: boolean;
  /** A vertical fin at each bay edge: the dark-glass family. */
  readonly fin: boolean;
  /** Share of rooms lit after dark: about half, the early evening the films are set in (15 December). */
  readonly lit: number;
  /** A shop's interior seen through the glass, lit day and night: the podium family. */
  readonly interior: boolean;
  /**
   * `punched`: windows set in a wall. `curtain`: a skin of glass panels on
   * mullions, an opaque spandrel band at every floor, each panel tilted a
   * hair so the sky it mirrors breaks up the way real glass does.
   */
  readonly skin: 'punched' | 'curtain';
  /** Curtain skins: the spandrel band at each floor, metres, and its colour. */
  readonly spandrel: number;
  readonly spandrelColour: string;
  /** Curtain skins: mullion width, metres. */
  readonly mullion: number;
  /** Curtain skins: how far each panel's mirror wanders, 0 to 1. */
  readonly tilt: number;
  /** Stone piers between the bays, metres wide; 0 for none. */
  readonly pier: number;
}

export const TOWER_FACADES: Readonly<Record<TowerFacade, TowerFacadeDef>> = {
  /* Ref 05's glass towers: fine modules, a floor line, panels that each catch their own sky. */
  curtain: {
    bay: 1.5,
    bays: 8,
    storeys: 8,
    glassWide: 1,
    glassTall: 1,
    wall: '#6d7b86',
    frame: '#c4ccd2',
    glass: '#7f9cb2',
    glassMetal: 0.92,
    glassRough: 0.05,
    wallRough: 0.35,
    slab: 0,
    balcony: false,
    fin: false,
    lit: 0.46,
    interior: false,
    skin: 'curtain',
    spandrel: 0.9,
    spandrelColour: '#5a6a78',
    mullion: 0.09,
    tilt: 0.8,
    pier: 0,
  },
  stone: {
    bay: 3.2,
    bays: 6,
    storeys: 8,
    glassWide: 0.5,
    glassTall: 0.62,
    wall: '#cbbda5',
    frame: '#3d3a36',
    glass: '#33414a',
    glassMetal: 0.6,
    glassRough: 0.12,
    wallRough: 0.85,
    slab: 0.35,
    balcony: false,
    fin: false,
    lit: 0.5,
    interior: false,
    skin: 'punched',
    spandrel: 0,
    spandrelColour: '#000000',
    mullion: 0,
    tilt: 0,
    pier: 0,
  },
  residential: {
    bay: 3.4,
    bays: 6,
    storeys: 8,
    glassWide: 0.72,
    glassTall: 0.68,
    wall: '#ece8e0',
    frame: '#2f3235',
    glass: '#46606e',
    glassMetal: 0.65,
    glassRough: 0.1,
    wallRough: 0.75,
    slab: 0.4,
    balcony: true,
    fin: false,
    lit: 0.52,
    interior: false,
    skin: 'punched',
    spandrel: 0,
    spandrelColour: '#000000',
    mullion: 0,
    tilt: 0,
    pier: 0,
  },
  /* Dark glass between bronze fins: ref 01's dusk towers. */
  fins: {
    bay: 1.5,
    bays: 8,
    storeys: 8,
    glassWide: 1,
    glassTall: 1,
    wall: '#24292d',
    frame: '#9b7b55',
    glass: '#55697a',
    glassMetal: 0.94,
    glassRough: 0.04,
    wallRough: 0.5,
    slab: 0,
    balcony: false,
    fin: true,
    lit: 0.44,
    interior: false,
    skin: 'curtain',
    spandrel: 1.1,
    spandrelColour: '#7a5f43',
    mullion: 0.07,
    tilt: 0.6,
    pier: 0,
  },
  /* Ref 12's ornate towers: stone piers between deep-set glass, stone spandrels. */
  stoneglass: {
    bay: 3,
    bays: 6,
    storeys: 8,
    glassWide: 1,
    glassTall: 1,
    wall: '#c4b08c',
    frame: '#3a3f44',
    glass: '#8ea8b8',
    glassMetal: 0.88,
    glassRough: 0.06,
    wallRough: 0.8,
    slab: 0,
    balcony: false,
    fin: false,
    lit: 0.5,
    interior: false,
    skin: 'curtain',
    spandrel: 1.2,
    spandrelColour: '#c8b898',
    mullion: 0.08,
    tilt: 0.5,
    pier: 0.75,
  },
  /* Ref 08's hero: mirror glass, nearly no spandrel; the diagonal grid is geometry. */
  diagrid: {
    bay: 1.5,
    bays: 8,
    storeys: 8,
    glassWide: 1,
    glassTall: 1,
    wall: '#3c4c5a',
    frame: '#d8dee2',
    glass: '#8cb0c8',
    glassMetal: 0.96,
    glassRough: 0.03,
    wallRough: 0.3,
    slab: 0,
    balcony: false,
    fin: false,
    lit: 0.4,
    interior: false,
    skin: 'curtain',
    spandrel: 0.35,
    spandrelColour: '#2f3d4a',
    mullion: 0.06,
    tilt: 0.9,
    pier: 0,
  },
  /*
   * The podium: a double-height shopfront, one storey of glass in slim dark
   * frames with a fascia band above it and the shop's own lit room behind,
   * which is the whole lower half of `ref-retail-street-towers-dusk.jpg`.
   */
  shopfront: {
    bay: 2.4,
    /* Eight bays, one per trade in `shopInterior.ts`: a row of different shops. */
    bays: 8,
    storeys: 1,
    glassWide: 0.9,
    glassTall: 0.66,
    wall: '#2b2a29',
    frame: '#1d1e20',
    glass: '#3c4a52',
    glassMetal: 0.12,
    glassRough: 0.08,
    wallRough: 0.6,
    slab: 0,
    balcony: false,
    fin: false,
    lit: 1,
    interior: true,
    skin: 'punched',
    spandrel: 0,
    spandrelColour: '#000000',
    mullion: 0,
    tilt: 0,
    pier: 0,
  },
};

/** Night: how bright a lit room burns, and the crown's light band. */
export const TOWER_NIGHT = {
  /* 1.15 until 16 December: under the cold grade the brightest rooms burned out to blue-white. */
  rooms: 0.9,
  crown: 3,
  /** The rooms are not dark by day: a hint of interior behind the glass. */
  roomsByDay: 0.0,
  /** A shop is lit all day; brighter once the street is dark. */
  /* 16 December: by day the shop rooms barely read through the glass; brighter, so you can see in. */
  shopsByDay: 1.05,
  shops: 1.6,
  /**
   * Aviation lights (16 December, "the city looks dry"): every tower this
   * tall carries a small red light on each roof corner, and every mast and
   * needle tip burns red. Over a dark skyline they are what says city at a
   * glance. Metres; `size` is the light's side.
   */
  beacon: { colour: '#ff3b2e', fromHeight: 95, size: 0.9, inset: 0.6 },
} as const;

/**
 * Downtown's sky backdrop: which panorama an hour shows, and how bright.
 * Hours on the sim clock; `apps/client/src/world/city/CityTowers.tsx` reads it.
 */
export const CITY_SKY = {
  dawnFrom: 5.5,
  dayFrom: 8,
  dayTo: 17,
  goldenFrom: 17,
  duskFrom: 19.5,
  /** At full night the dusk panorama keeps this share, so stars of light stay. */
  nightShare: 0.25,
  /**
   * Aerial perspective: past `near` metres a tower fades toward its sky's
   * horizon haze, up to `amount` of it at `far`, so the skyline steps back
   * in paler layers instead of standing as flat slabs. The colours are the
   * cleaned panoramas' own horizon band (`ASSETS.csv`).
   */
  haze: {
    /* 160 until 16 December: the middle band needs a breath of air too, so three layers read. */
    near: 110,
    far: 760,
    colour: { day: '#a3c2dc', golden: '#b4b6cc', dusk: '#6a5a86' },
    amount: { day: 0.26, golden: 0.2, dusk: 0.2 },
  },
  /**
   * Brings the baked travertine's pale average back to one, so the wall
   * colour under it reads as the family's own (`CityTowers.tsx`).
   */
  stoneLift: 1.3,
  /** Stone's share of the sky fill glass gets, so sun and shade model it. */
  stoneFill: 0.4,
  /** How strongly tower glass and metal mirror the sky panorama. */
  reflection: { day: 1, golden: 0.9, dusk: 0.45 },
} as const;

/**
 * The street wall: the ordinary buildings along the kerb, redrawn as a lit
 * shopfront podium with a painted facade above (`docs/design/CITY-LEVEL.md`).
 * Heights are rolled per building between these storeys, so the frontage
 * is a city street wall rather than a row of three-storey boxes.
 */
export const STREET_WALL = {
  /** The shopfront storey, metres: double height, like the references. */
  podium: 5,
  /** Upper storeys by silhouette family, inclusive. */
  storeys: {
    shophouse: [4, 8],
    tenement: [6, 11],
    tower: [12, 20],
  },
  storey: 3.4,
  /** Share of street-wall roofs planted as gardens. */
  gardens: 0.55,
  /** Which facade families the floors above the shops take, and how often. */
  /*
   * Over the shops, the same skins as the towers (15 December: no flat
   * punched-window boxes in view); residential balconies stay for a few.
   */
  facades: [
    { facade: 'stoneglass', weight: 4 },
    { facade: 'curtain', weight: 3 },
    { facade: 'fins', weight: 2 },
    { facade: 'residential', weight: 1 },
  ],
  /** The building's own colour is mixed this far towards white for the tint. */
  pale: 0.55,
  /** The glass canopy over the shops, metres out from the wall. */
  canopy: 1.6,
  /**
   * What stands on a street-wall roof behind the parapet (15 December, the
   * founder's aerial: bare roofs read as boxes): a lift overrun, a bank of
   * condensers, vent stacks and, on some, a water tank on its frame.
   * Metres, and the share of roofs that carry a tank.
   */
  roof: {
    overrun: { width: 2.6, depth: 2.2, height: 2.4 },
    condenser: { width: 1.1, depth: 0.8, height: 0.9, gap: 0.5, most: 4 },
    vent: { size: 0.32, height: 1.3, most: 3 },
    tank: { size: 2.2, height: 2.0, legs: 1.6, share: 0.45 },
    skylight: { length: 1.6, width: 1.1, height: 0.45, gap: 0.9, most: 5 },
    /** Kept this far in from the parapet. */
    inset: 1.4,
  },
  /** The top storey stepped back as a glazed attic on this share of buildings. */
  attic: { share: 0.4, inset: 1.6, facade: 'curtain' },
  /** A projecting string course every so many storeys, metres out and tall. */
  course: { every: 3, out: 0.12, height: 0.22 },
  /**
   * Balconies stacked up the front on this share of the stone and finned
   * fronts (15 December: identical grids): a slab and a solid front rail,
   * one or two a storey, so the face has depth and shadow in it. Metres.
   */
  balcony: {
    share: 0.5,
    on: ['stoneglass', 'fins'],
    width: 2.8,
    out: 1.1,
    slab: 0.18,
    rail: 1.0,
    railThick: 0.08,
    /** A front this wide or wider takes two a storey. */
    pairFrom: 9,
  },
} as const satisfies {
  podium: number;
  storeys: Readonly<Record<string, readonly [number, number]>>;
  storey: number;
  facades: readonly { facade: TowerFacade; weight: number }[];
  pale: number;
  canopy: number;
  gardens: number;
  roof: unknown;
  attic: { share: number; inset: number; facade: TowerFacade };
  course: { every: number; out: number; height: number };
  balcony: {
    share: number;
    on: readonly TowerFacade[];
    width: number;
    out: number;
    slab: number;
    rail: number;
    railThick: number;
    pairFrom: number;
  };
};

/**
 * The towers' long shadows on the street at a low sun
 * (`apps/client/src/world/city/TowerShadows.tsx`). The sun's shadow map
 * covers only the few dozen metres round the player; past that, a tower's
 * shadow is a soft dark shape laid on the ground, which is what draws the
 * long golden-hour stripes across the boulevard in ref 12 of 15 December.
 */
export const TOWER_SHADOW = {
  /** How dark the shadow lies, 0 to 1, with the sun well up. */
  strength: 0.42,
  /** The longest a shadow is drawn, metres. */
  reach: 420,
  /** The ground the shadows are drawn over: a square this many metres on a side. */
  span: 1100,
  /** Texels on a side of the shadow picture. */
  texels: 1024,
  /** Metres above the road: just over the kerb, so pavements take it too. */
  lift: 0.17,
  /** Inside this distance from the player the sun's own shadow map is used instead. */
  fadeFrom: 20,
  fadeTo: 36,
  /** The sun's height (sine of its elevation) where the shadow starts and is full. */
  lowSun: 0.03,
  fullSun: 0.14,
  /** Hours of the game between two pictures: ten minutes, about a minute of play. */
  stepHours: 1 / 6,
  /** Boxes whose shadows are painted in one frame. */
  perFrame: 90,
  /** Seconds over which a new picture takes over from the old one. */
  blendSeconds: 3,
} as const;

/**
 * The rooms behind the tower glass (`apps/client/src/world/city/roomGlass.ts`).
 * A curtain wall's panels are narrow, so a room spans a few of them.
 */
export const TOWER_ROOMS = {
  /** Panels to a room on a curtain wall (bays narrower than 2 m). */
  curtainBays: 2,
  /** How deep a room runs behind the glass, in metres. */
  depthM: 5,
  /** The daylight share a room shows through the glass by day. */
  day: 0.32,
  /** And at night, once the lamps are on: the room is lit or it is dark. */
  night: 0.015,
  /**
   * How far the glass sits back in the wall, metres (15 December, the
   * founder's aerial: "flat boxes with painted window squares"). Every
   * pane shows its reveal, the side of the opening, on the side away from
   * the eye, so a facade reads as a wall with holes in it, not a picture.
   */
  revealM: 0.24,
  /** How dark the reveal's side is against the wall's face. */
  revealShade: 0.5,
  /**
   * Who is home at night (16 December: every tower lit the same grid at
   * the same brightness). Rooms light by flat, not one by one: a flat is
   * `flatRooms` rooms of one floor. Whole stretches of a floor go dark
   * (offices shut), most lit flats are warm, a few cool, and each flat
   * has its own brightness.
   */
  occupancy: {
    flatRooms: 2,
    /** Rooms in a stretch of floor that shuts as one, and the share that are dark. */
    stretchRooms: 8,
    darkStretch: 0.22,
    /** Share of the other flats with nobody home. */
    darkFlat: 0.42,
    /** Share of the lit flats in cool light (a screen, a daylight bulb). */
    cool: 0.14,
    warm: '#ffb46a',
    coolLight: '#cfe0ff',
    /** Brightness of a lit flat, from the dimmest to the brightest. */
    level: [0.45, 1.15],
  },
} as const;
