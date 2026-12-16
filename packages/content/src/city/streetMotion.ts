/**
 * Things on the street that move on their own (the founder, 16 December:
 * "steam, falling flakes, flags, trees in the wind"): banners on the lamp
 * columns that ripple in the city's wind, and steam rising off the market
 * stalls on a cold day. The client draws each as one instanced call
 * (`apps/client/src/world/life/StreetMotion.tsx`); these are the dials.
 *
 * Washing on lines, curtains blowing out of open windows, chimney smoke
 * and pigeons on the square are here too: one draw call each.
 *
 * The banners are plain cloth in the street's own colours, with a pale
 * band: no word, no logo, no flag of anywhere.
 */

export const STREET_MOTION = {
  banner: {
    /** Every this many streetlights wears a banner. */
    everyLamp: 2,
    /** Cloth size, metres, and how far its top hangs below the column's top. */
    width: 0.62,
    height: 1.6,
    belowTopM: 1.4,
    /** Gap between the column and the cloth's hem, metres. */
    gapM: 0.1,
    /** Ripple: radians of phase per metre out from the column, and waves a second at full wind. */
    waveK: 7,
    waveHz: 1.6,
    /** How far the free edge swings at full wind, metres. */
    swingM: 0.09,
    colours: ['#2f5d62', '#b5832e', '#8a3b32', '#3c4f7a'] as const,
    band: '#efe6d2',
  },
  steam: {
    /** The share of stalls that are cooking something. */
    stallShare: 0.6,
    /** Puffs per vent, rising at this pace, living this long, metres and seconds. */
    puffs: 6,
    riseMps: 0.35,
    lifeS: 3.2,
    /** Puff size at birth and at the end, metres, and how dense. */
    startM: 0.18,
    endM: 0.75,
    opacity: 0.22,
    /** Where it leaves the stall: height above the ground, metres. */
    fromM: 1.15,
  },
  /** Washing on a line strung across an upper window, swinging in the wind. */
  laundry: {
    /** The share of street-wall buildings with washing out. */
    share: 0.3,
    /** How far out from the wall the line runs, and how high above the storey's floor. */
    outM: 0.45,
    lineM: 1.15,
    /** The line's length, metres, and the garments pegged on it. */
    spanM: 3.2,
    garments: [4, 7] as const,
    /** A garment's width and drop, metres, smallest and largest. */
    widthM: [0.32, 0.62] as const,
    dropM: [0.42, 0.85] as const,
    /** How far a garment swings out at full wind, radians, and how often. */
    swing: 0.55,
    swingHz: 0.7,
    colours: ['#e9e4d8', '#8aa1b8', '#c9785d', '#e2c25a', '#5f7f68', '#d8d3cb', '#4c5d7a'] as const,
    line: '#d9d4c8',
  },
  /** A curtain blowing out of an open upper window. */
  curtain: {
    share: 0.35,
    /** The open window, metres, its sill above the storey's floor, and its dark inside. */
    windowW: 1.0,
    windowH: 1.45,
    sillM: 0.85,
    inside: '#1d1f24',
    /** The curtain's drop, and how far it billows out at full wind, radians. */
    dropM: 1.3,
    billow: 0.75,
    billowHz: 0.45,
    colours: ['#efe7d6', '#d9c7a6', '#b9c8cf', '#e6d2cf'] as const,
  },
  /** Chimney stacks on the street wall's roofs, and the smoke off them in the cold. */
  chimney: {
    share: 0.5,
    /** The stack, metres: across, and its height above the coping. */
    sizeM: 0.7,
    heightM: 1.5,
    colour: '#7a5a4a',
    /** Smoke: puffs per stack, rise, life, size at birth and end, density, drift with the wind. */
    puffs: 7,
    riseMps: 0.5,
    lifeS: 6,
    startM: 0.5,
    endM: 2.6,
    opacity: 0.2,
    driftMps: 1.6,
    smoke: '#c9ccd2',
  },
  /** Pigeons on the square: pecking, and lifting off when someone comes close. */
  birds: {
    /** Flocks on a square, and birds in each. */
    flocks: 3,
    perFlock: [5, 9] as const,
    /** How far from the flock's spot a bird wanders, metres. */
    spreadM: 1.6,
    /** Someone closer than this, metres, and the flock lifts off. */
    startleM: 3.5,
    /** Take-off: climb, metres a second; speed away; how high they circle; how long they stay up. */
    climbMps: 2.6,
    flyMps: 5,
    circleM: 7,
    upS: [6, 11] as const,
    /** Wing beats a second in flight, and pecks a second on the ground. */
    flapHz: 7,
    peckHz: [0.4, 1.1] as const,
    /** Body length, metres. */
    sizeM: 0.32,
    colours: ['#7d828c', '#6c707a', '#8b8f96', '#5d6068', '#9a9184'] as const,
  },
} as const;

/**
 * Rain on a street outside winter: the same streaks as sleet's rain (`SLEET`),
 * with the puddles ringing and the lamps shining in the wet.
 */
export const RAIN_STREET = {
  wet: 0.95,
  puddleExtra: 0.06,
  ripple: 0.85,
  glint: 1.4,
} as const;
