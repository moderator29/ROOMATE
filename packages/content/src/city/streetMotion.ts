/**
 * Things on the street that move on their own (the founder, 16 December:
 * "steam, falling flakes, flags, trees in the wind"): banners on the lamp
 * columns that ripple in the city's wind, and steam rising off the market
 * stalls on a cold day. The client draws each as one instanced call
 * (`apps/client/src/world/life/StreetMotion.tsx`); these are the dials.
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
} as const;
