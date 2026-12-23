/**
 * The sun and the sky over the streets, round the clock.
 *
 * `TIME_OF_DAY` lights rooms: its sun stays between 18 and 48 degrees up so
 * that a home with its front cut away is never thrown into its own walls'
 * shade. Out of doors that left dawn and dusk without a long shadow. This is
 * the outdoor sun: it comes up at the end of the street, rakes along it, and
 * goes down at the other end.
 *
 * Hours are the light's hours: in winter the afternoon's light runs ahead of
 * the clock (`WINTER.light`), so the sun is down by a quarter past five.
 */

/** The light out of doors at one hour. Bearing in degrees, 0 towards +Z and 90 towards +X. */
export interface OutdoorSunKey {
  readonly hour: number;
  readonly bearing: number;
  /** Degrees above the horizon. At 8 a shadow is seven times as long as the thing is tall. */
  readonly elevation: number;
  readonly colour: string;
  /** In the same measure as `TIME_OF_DAY`'s `sunIntensity`. */
  readonly strength: number;
  /** The open sky's own light (`SKY_FILL`), which is all that reaches the shade. */
  readonly fill: number;
}

const MOON = { bearing: 20, elevation: 60 } as const;

/**
 * The streets of Market Row run along X and Z between towers, so a low sun
 * only reaches the ground from the end of a street. At 90 in the morning and
 * -84 in the evening it reaches the most of them (counted over every tower;
 * a few degrees either way and none is lit). It is held there while it climbs,
 * and at midday it stands high and nearly in line with the streets that run
 * the other way: from 45 degrees round, where it used to be, a third of the
 * streets had sun on them at noon; from 10 round and 60 up, two thirds do.
 *
 * The sun and the moon never slide into one another: one fades out where it
 * stands and the other comes up where it stands, so no shadow wheels round.
 */
export const OUTDOOR_SUN: readonly OutdoorSunKey[] = [
  { hour: 0, ...MOON, colour: '#8fa6d8', strength: 0.3, fill: 0.08 },
  { hour: 5, ...MOON, colour: '#8fa6d8', strength: 0.3, fill: 0.08 },
  { hour: 5.7, ...MOON, colour: '#8fa6d8', strength: 0, fill: 0.3 },
  { hour: 5.71, bearing: 90, elevation: 3.5, colour: '#ff9450', strength: 0, fill: 0.3 },
  { hour: 6.2, bearing: 90, elevation: 5, colour: '#ffa060', strength: 1.8, fill: 0.8 },
  { hour: 7, bearing: 90, elevation: 8, colour: '#ffbd82', strength: 2.3, fill: 1.4 },
  { hour: 8, bearing: 90, elevation: 16, colour: '#ffdcb2', strength: 1.9, fill: 1.8 },
  { hour: 9, bearing: 88, elevation: 27, colour: '#ffebcc', strength: 1.95, fill: 2.1 },
  { hour: 10.5, bearing: 60, elevation: 45, colour: '#fff3de', strength: 2, fill: 2.4 },
  { hour: 11.5, bearing: 14, elevation: 57, colour: '#fff6e2', strength: 2.1, fill: 2.5 },
  { hour: 12, bearing: 10, elevation: 60, colour: '#fff6e2', strength: 2.1, fill: 2.5 },
  { hour: 14, bearing: 2, elevation: 54, colour: '#fff3dc', strength: 2.1, fill: 2.4 },
  { hour: 15, bearing: -10, elevation: 44, colour: '#ffeccc', strength: 2.1, fill: 2.2 },
  { hour: 16, bearing: -60, elevation: 30, colour: '#ffddaa', strength: 2.1, fill: 1.8 },
  { hour: 17, bearing: -82, elevation: 18, colour: '#ffc684', strength: 2.2, fill: 1.5 },
  { hour: 18, bearing: -84, elevation: 8, colour: '#ffa45a', strength: 2.2, fill: 1.1 },
  { hour: 18.6, bearing: -84, elevation: 4.5, colour: '#ff8848', strength: 1.4, fill: 0.8 },
  { hour: 18.99, bearing: -84, elevation: 3.5, colour: '#ff7c40', strength: 0, fill: 0.5 },
  { hour: 19, ...MOON, colour: '#a2a8d8', strength: 0, fill: 0.5 },
  { hour: 19.8, ...MOON, colour: '#a2a8d8', strength: 0.5, fill: 0.25 },
  { hour: 21, ...MOON, colour: '#9fb0e0', strength: 0.45, fill: 0.08 },
];

/**
 * What the open sky gives the shade, and what pale ground and snow give back
 * from below. Without it a wall, a bench or a back turned from the sun was
 * lit by the sky's picture alone and went near black at midday.
 */
export const SKY_FILL = { sky: '#ccdaf0', ground: '#cfcac4' } as const;

/**
 * What the street gives back at night. Lit windows and lamps fall on the
 * snow, and the snow throws them up again: it reaches the sides of whoever
 * walks there, his fur and his clothes, and not the ground, which looks at
 * the sky and stays dark. Without it a raccoon beside a bright shop window
 * was a black shape. It comes on as the lamps do and holds till first light.
 */
export const STREET_GLOW = {
  colour: '#ffe0c4',
  /** The share of it a street without snow gives back: paving and tarmac are darker. */
  bare: 0.6,
  hours: [
    { hour: 0, strength: 2.5 },
    { hour: 5, strength: 2.5 },
    { hour: 6.2, strength: 0 },
    { hour: 18, strength: 0 },
    { hour: 19.8, strength: 2.5 },
  ],
} as const;

/** The sun the sky draws goes on down past the last street-level light, this fast. */
export const SUN_SET = {
  /** The last and first hours the sun is over the horizon's roofs, and how high it is then. */
  dusk: 18.99,
  dawn: 5.71,
  elevation: 3.5,
  /** Degrees an hour it sinks after that: the afterglow lasts about two hours. */
  degreesPerHour: 5,
} as const;

/** One stop of the sky over the street. Colours are sRGB. */
export interface CitySkyKey {
  readonly hour: number;
  readonly zenith: string;
  readonly horizon: string;
  /** Round the sun, and the warm band on the horizon under it. */
  readonly glow: string;
  readonly cloudLit: string;
  readonly cloudShade: string;
  readonly cloudCover: number;
  /** 0 by day, 1 at full night: stars and the moon. */
  readonly night: number;
}

const NIGHT_SKY = {
  zenith: '#070c20',
  horizon: '#232c4a',
  glow: '#2d3a60',
  cloudLit: '#2c3656',
  cloudShade: '#10162c',
  cloudCover: 0.34,
  night: 1,
} as const;

/** A clear day's sky: pale and warm at dawn, a clean blue by day, a burning edge at sunset. */
export const CITY_SKY_KEYS: readonly CitySkyKey[] = [
  { hour: 0, ...NIGHT_SKY },
  { hour: 4.5, ...NIGHT_SKY },
  {
    hour: 5.6,
    zenith: '#243565',
    horizon: '#a88292',
    glow: '#e08f70',
    cloudLit: '#c98a86',
    cloudShade: '#454869',
    cloudCover: 0.42,
    night: 0.35,
  },
  {
    hour: 7,
    zenith: '#79a9e0',
    horizon: '#f6dcc0',
    glow: '#ffcb8c',
    cloudLit: '#ffe8d0',
    cloudShade: '#b3b3c8',
    cloudCover: 0.4,
    night: 0,
  },
  {
    hour: 9,
    zenith: '#4c90dc',
    horizon: '#d6e6f0',
    glow: '#fff0d6',
    cloudLit: '#ffffff',
    cloudShade: '#b9c6d8',
    cloudCover: 0.36,
    night: 0,
  },
  {
    hour: 12,
    zenith: '#3480d6',
    horizon: '#c2ddf0',
    glow: '#fff6e4',
    cloudLit: '#ffffff',
    cloudShade: '#bccadc',
    cloudCover: 0.36,
    night: 0,
  },
  {
    hour: 16,
    zenith: '#4184cc',
    horizon: '#dbe2e2',
    glow: '#ffe6bc',
    cloudLit: '#fff2dc',
    cloudShade: '#b0b8cc',
    cloudCover: 0.38,
    night: 0,
  },
  {
    hour: 18,
    zenith: '#4f6ea8',
    horizon: '#f2bc8c',
    glow: '#ffa254',
    cloudLit: '#ffc694',
    cloudShade: '#7f7a9c',
    cloudCover: 0.44,
    night: 0,
  },
  {
    hour: 19,
    zenith: '#2f3c7c',
    horizon: '#cf8a8c',
    glow: '#ff8656',
    cloudLit: '#ee9c90',
    cloudShade: '#514e7e',
    cloudCover: 0.44,
    night: 0.1,
  },
  {
    hour: 20.2,
    zenith: '#17204e',
    horizon: '#5a5486',
    glow: '#b87090',
    cloudLit: '#76608e',
    cloudShade: '#292c50',
    cloudCover: 0.4,
    night: 0.45,
  },
  { hour: 20.8, ...NIGHT_SKY },
];

/** Snow, sleet, rain or cloud over the street: the same sky with a lid of cloud under it. */
export const CITY_SKY_VEIL = {
  /** The hue the sky, its horizon and its clouds go toward, each at the hour's own brightness. */
  colour: '#a9b4c6',
  /** How far they go. The horizon keeps a little more of the hour, so a grey dawn is still a dawn. */
  zenith: 0.8,
  horizon: 0.6,
  cloudCover: 0.8,
  /** What is left of the sun on the ground, and how much more the sky itself gives. */
  sunlight: 0.35,
  fill: 1.35,
  /** What is left of the sun's disc and glow, and of the stars. */
  sun: 0.16,
  stars: 0.1,
} as const;

/** How much of the winter air's cold is taken off while the sun is this low, so dawn and dusk stay warm. */
export const LOW_SUN_AIR = { below: 22, warmth: 0.75 } as const;
