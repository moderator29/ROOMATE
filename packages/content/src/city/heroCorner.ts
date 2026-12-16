/**
 * The hero corner: the stretch of the Row the camera spends its time on —
 * Number 14 and its neighbours on the south side of street-e2, and the
 * block behind them at the junction. Here the district kit's flat window
 * cards get real windows (a stone surround, a sill, glazing bars, a room
 * behind the glass, lit or not), the shops get fitted shopfronts under
 * striped awnings, the roofs get cornices, and Number 14 gets a front door
 * worth coming home to. Every number the client draws them with is here.
 */

import { MATERIAL_LIBRARY } from '../materials/library.js';

export interface HeroShopfront {
  /** The building it is fitted to, by id. */
  readonly building: string;
  /** Across the front from the building's middle, metres; positive is to its right. */
  readonly u: number;
  readonly width: number;
  /** The shop's paint: frame, fascia and awning stripe. */
  readonly colour: string;
  /** The pictogram on its fascia, never a word. */
  readonly pictogram: 'cup' | 'loaf' | 'leaf' | 'star';
}

export const HERO_CORNER = {
  /** Buildings whose middle is inside this box, district metres, are the hero corner's. */
  area: { minX: -36, maxX: 18, minZ: -6, maxZ: 14 },
  /** The one with the front door. */
  home: 'number-14',

  window: {
    /** Stone surround: jamb width, how far it stands out from the wall, metres. */
    jambM: 0.14,
    surroundDepthM: 0.24,
    /** The head over the window, metres: taller and deeper than the jambs. */
    headM: 0.2,
    headDepthM: 0.3,
    /** The sill: how far past the jambs, how deep and how thick, metres. */
    sillOverM: 0.12,
    sillDepthM: 0.34,
    sillM: 0.09,
    /** The room behind the glass stands this far out from the wall, metres. */
    roomM: 0.13,
    /** Glazing bars: how wide, and where the transom sits up the pane (0 to 1). */
    barM: 0.05,
    transomAt: 0.68,
    /** How many of the windows have somebody home, 0 to 1. */
    litShare: 0.55,
    /** A lit room by day, and once the lamps are up. */
    glowDay: 0.12,
    glowNight: 1.5,
    stone: '#d8cebc',
    bars: '#efece4',
  },

  /** A stepped stone cornice under every hero roof, with a row of dentils. */
  cornice: {
    stepsM: [0.24, 0.42] as const,
    heightM: 0.22,
    dentilM: 0.13,
    dentilEveryM: 0.34,
    stone: '#d2c7b3',
  },

  /** A darker stone base course along the ground floor, metres. */
  plinth: { heightM: 0.85, proudM: 0.07, stone: '#8f8678' },

  shopfronts: [
    { building: 'number-14', u: -6.4, width: 4.4, colour: '#2f5a4a', pictogram: 'loaf' },
    { building: 'number-14', u: 6.4, width: 4.4, colour: '#7a3029', pictogram: 'cup' },
  ] as readonly HeroShopfront[],

  shop: {
    /** Bottom panel, glass band and fascia heights, metres. */
    riserM: 0.62,
    glassTopM: 2.5,
    fasciaM: 0.55,
    pilasterM: 0.26,
    /** The awning: how far out, how far its front drops, metres. */
    awningOutM: 1.15,
    awningDropM: 0.42,
    /** Warm light thrown on the pavement in front, metres out, and how bright at night. */
    poolM: 3.2,
    poolNight: 0.55,
    glowDay: 0.35,
    glowNight: 1.6,
    cream: '#efe6d2',
  },

  /** Number 14's front door. */
  entrance: {
    /** The pavement's top, metres: the first step stands on it. */
    pavementY: 0.15,
    stepRiseM: 0.16,
    steps: [
      { width: 2.3, depth: 0.95 },
      { width: 2.0, depth: 0.58 },
    ],
    door: { width: 1.06, height: 2.25, colour: '#1e3b35' },
    fanlightM: 0.46,
    pilasterM: 0.3,
    canopy: { width: 2.6, depth: 1.25, thickM: 0.1, aboveDoorM: 0.95, colour: '#2b2d31' },
    /** The house number's plaque, metres, and the lamp's height up the wall. */
    plaque: { width: 0.36, height: 0.27, colour: '#203154' },
    lampY: 2.45,
    lampColour: '#ffcf8a',
    /** The lamp's own light: brightness at night, how far it reaches, metres. */
    lampLight: 3.5,
    lampReachM: 6,
    brass: MATERIAL_LIBRARY.brass.colour,
    metal: '#26272a',
    /** Two potted conifers either side of the steps. */
    shrub: { potM: 0.5, heightM: 1.25, pot: '#6c625a', leaf: '#2c4a36' },
  },
} as const;
