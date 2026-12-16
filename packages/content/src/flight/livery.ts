/**
 * ROOMATE's own airline livery (founder, 16 December: "on the planes the
 * branding should be roomate okay with our branding name").
 *
 * Every passenger aircraft on the field flies for ROOMATE. Its three lines
 * share one identity: a white body over a deep night-indigo belly, the
 * ROOMATE name in the brand's rounded face above the windows with the gold
 * crown over its first O, and on the tail the app icon's mark, a gold ring
 * under a gold crown. Gold is the accent and only the accent: the pinstripe,
 * the crown, the engine lips. The lines differ in small, clean ways (the
 * Hop's gold fin, North's deeper indigo skirt) so a mixed apron still reads
 * as one airline. Freighters stay plain white with no lettering.
 *
 * The carrier ids (`bandit`, `hopscotch`, `lumen`) are the lines' radio
 * callsigns, the way a real airline's callsign can differ from its name, so
 * the recorded tower lines still fit.
 *
 * No other brand, emblem or lettering appears on any aircraft.
 */

import type { CarrierId } from './routes.js';

/** The brand's colours as they are painted: the app icon's night and gold, lifted for sunlight. */
export const ROOMATE_LIVERY_COLOURS = {
  /** The icon's night indigo, a touch lighter so it reads as colour in shade. */
  indigo: '#2a2163',
  /** The icon's deepest night, for the skirt on North and the ring's inside. */
  indigoDeep: '#1a1440',
  /** The wordmark's gold face and its deep bevel. */
  gold: '#f5b427',
  goldDeep: '#c8830d',
  /** The icon's pearl: the three dots on the crown. */
  pearl: '#fff6e4',
  /** Body white: warm, never blue. */
  body: '#f6f5f0',
  /** The Hop's cream crown band. */
  cream: '#f4ecdc',
} as const;

const L = ROOMATE_LIVERY_COLOURS;

/** One line's paint: everything else is shared. */
export interface RoomateLineLook {
  /** Over the crown and down the sides to the belly. */
  readonly top: string;
  readonly belly: string;
  /** The belly's half-width round the body, as a share of a full turn. */
  readonly bellyWidth: number;
  /** The gold pinstripe along the top of the belly. */
  readonly pinstripe: string;
  /** The fin's ground and the mark's colours on it. */
  readonly fin: string;
  readonly finMark: string;
  readonly finMarkInner: string;
  /** Engine cowls, and the lip ring at their intake. */
  readonly nacelle: string;
  readonly nacelleLip: string;
  /** The name over the windows, its bevel, and the crown over its first O. */
  readonly name: string;
  readonly nameDeep: string;
  readonly crown: string;
  /** The small word after the name: the line's own, or none for the mainline. */
  readonly subtitle: string | null;
  readonly subtitleColour: string;
}

export const ROOMATE_LINES: Readonly<Record<CarrierId, RoomateLineLook>> = {
  /* The mainline: white over indigo, a double gold pinstripe, an indigo fin. */
  bandit: {
    top: L.body,
    belly: L.indigo,
    bellyWidth: 0.16,
    pinstripe: L.gold,
    fin: L.indigo,
    finMark: L.gold,
    finMarkInner: L.indigo,
    nacelle: L.indigo,
    nacelleLip: L.gold,
    name: L.indigo,
    nameDeep: L.indigoDeep,
    crown: L.gold,
    subtitle: null,
    subtitleColour: L.goldDeep,
  },
  /* The short hops: the same body, a narrower belly and a gold fin with an indigo mark. */
  hopscotch: {
    top: L.body,
    belly: L.indigo,
    bellyWidth: 0.12,
    pinstripe: L.gold,
    fin: L.gold,
    finMark: L.indigo,
    finMarkInner: L.gold,
    nacelle: L.gold,
    nacelleLip: L.indigo,
    name: L.indigo,
    nameDeep: L.indigoDeep,
    crown: L.gold,
    subtitle: 'Hop',
    subtitleColour: L.goldDeep,
  },
  /* The snow route: a deeper indigo skirt that rises higher, pearl over gold on the fin. */
  lumen: {
    top: L.body,
    belly: L.indigoDeep,
    bellyWidth: 0.2,
    pinstripe: L.gold,
    fin: L.indigoDeep,
    finMark: L.gold,
    finMarkInner: L.indigoDeep,
    nacelle: L.indigoDeep,
    nacelleLip: L.gold,
    name: L.indigo,
    nameDeep: L.indigoDeep,
    crown: L.gold,
    subtitle: 'North',
    subtitleColour: L.goldDeep,
  },
};

/** The name painted on every passenger aircraft, and on the cabin's covers and bulkhead. */
export const ROOMATE_AIRLINE_NAME = 'ROOMATE';

/** The cabin's branded pieces: headrest covers, the bulkhead panels and the crew's wings. */
export const ROOMATE_CABIN_BRAND = {
  /** Headrest cover cloth, its indigo foot band and the gold on it. */
  coverCloth: L.cream,
  coverBand: L.indigo,
  coverGold: L.gold,
  /** The forward and aft bulkhead panels, facing down the cabin. */
  bulkhead: L.indigo,
  bulkheadGold: L.gold,
  /** Panel size on each side of the bulkhead doorway, metres. */
  bulkheadPanel: [0.78, 0.62] as const,
  /** Its centre above the floor. */
  bulkheadPanelY: 1.42,
} as const;
