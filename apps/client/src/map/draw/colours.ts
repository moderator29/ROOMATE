/**
 * The map's colours: the ground by day and by night, each district's accent,
 * and the light of the hour that turns one into the other.
 *
 * Two tables and one rule. The tables are the drawing's own tokens, because a
 * canvas cannot read a stylesheet; winter has its own pair, because snow is
 * another ground and not a tint. The rule is `paletteAt`: the game's hour,
 * weather and season in, one resolved set of colours out, which every map paints
 * with. Anything not in the table (a wall, an awning) goes through `lit`.
 */

import { lightHour } from '../../world/winter/light.ts';
import { LAMPS, getWeather, isWetWeather, type Season, type WeatherId } from '@roomate/content';
import { seasonNow } from '../../world/winter/season.ts';
import type { AreaKind } from './types.ts';

type Rgb = readonly [number, number, number];

export interface MapTokens {
  readonly land: string;
  readonly landDeep: string;
  readonly area: Readonly<Record<AreaKind, string>>;
  readonly waterDeep: string;
  readonly waterEdge: string;
  readonly bank: string;
  readonly glint: string;
  readonly road: string;
  readonly roadMain: string;
  readonly roadPlanned: string;
  readonly kerb: string;
  readonly paint: string;
  readonly tree: string;
  readonly treeLight: string;
  readonly treeTall: string;
  readonly shadow: string;
  readonly railCase: string;
  readonly paperWall: string;
  readonly paperRoof: string;
  readonly glass: string;
  readonly window: string;
  /** The way to a place: the line, and the edge round it. */
  readonly route: string;
  readonly routeCase: string;
  /** The player, the car they own, and the pin they dropped. */
  readonly you: string;
  readonly car: string;
  readonly pin: string;
  readonly label: string;
  readonly labelHalo: string;
  /** Lying snow, lit and in shade. Bare ground's own colours in summer, when none lies. */
  readonly snow: string;
  readonly snowShade: string;
  /** Ice along the banks. */
  readonly ice: string;
}

export const MAP_DAY: MapTokens = {
  land: '#b3d48c',
  landDeep: '#98c274',
  area: {
    water: '#58b4d6',
    park: '#93cc74',
    beach: '#f4deaa',
    square: '#ecdfc9',
    wharf: '#d9cdb8',
    wood: '#7fb268',
    field: '#dcdc8c',
    crop: '#c6d677',
    hill: '#a4cb7e',
    plot: '#e6e0d2',
    yard: '#d8d2c4',
    runway: '#7d8692',
    apron: '#c3c9cf',
    path: '#efe3c8',
  },
  waterDeep: '#3f9dc6',
  waterEdge: '#a5dcea',
  bank: '#ead9b0',
  glint: '#e4f7fb',
  road: '#ffffff',
  roadMain: '#ffe3a0',
  roadPlanned: '#f6f1e4',
  kerb: '#c5b99f',
  paint: '#d3c8b2',
  tree: '#5b9d51',
  treeLight: '#86c06a',
  treeTall: '#3f8157',
  shadow: 'rgba(38, 52, 84, 0.24)',
  railCase: '#ffffff',
  paperWall: '#f6f2e9',
  paperRoof: '#ffffff',
  glass: '#8fc0da',
  window: '#5f7f98',
  route: '#1d4fc4',
  routeCase: '#ffffff',
  you: '#1d4fc4',
  car: '#0d1730',
  pin: '#c8322b',
  label: '#0d1730',
  labelHalo: 'rgba(255, 255, 255, 0.92)',
  snow: '#ffffff',
  snowShade: '#dfe8f2',
  ice: '#e6f2f7',
};

export const MAP_NIGHT: MapTokens = {
  land: '#1d3350',
  landDeep: '#182b46',
  area: {
    water: '#12305c',
    park: '#1f4551',
    beach: '#4c4f62',
    square: '#454b69',
    wharf: '#3f4765',
    wood: '#1a3a48',
    field: '#2f435a',
    crop: '#28405a',
    hill: '#1f3856',
    plot: '#323b5e',
    yard: '#2f3857',
    runway: '#2a3248',
    apron: '#3a4460',
    path: '#4a4d63',
  },
  waterDeep: '#0d2549',
  waterEdge: '#2c5b8c',
  bank: '#3b4562',
  glint: '#7fb0e6',
  road: '#57608a',
  roadMain: '#c79a4e',
  roadPlanned: '#434c72',
  kerb: '#1a2444',
  paint: '#737ca3',
  tree: '#24505a',
  treeLight: '#2f6467',
  treeTall: '#1d444f',
  shadow: 'rgba(3, 8, 24, 0.42)',
  railCase: '#0f1a38',
  paperWall: '#596289',
  paperRoof: '#6a739b',
  glass: '#3c5c8c',
  window: '#ffd58a',
  route: '#8fb4ff',
  routeCase: '#0d1730',
  you: '#8fb4ff',
  car: '#ffffff',
  pin: '#ff8a7a',
  label: '#ffffff',
  labelHalo: 'rgba(8, 15, 36, 0.88)',
  snow: '#7f92c4',
  snowShade: '#5c6fa3',
  ice: '#6f8fc4',
};

/** The city under snow: white ground, black cleared roads, dark water. */
export const MAP_WINTER_DAY: MapTokens = {
  ...MAP_DAY,
  land: '#e4ebf5',
  landDeep: '#cdd9ea',
  area: {
    water: '#1f4f6e',
    park: '#d3dfe6',
    beach: '#e9e2d0',
    square: '#d9dbe0',
    wharf: '#c9b79c',
    wood: '#b9cbd4',
    field: '#eef2f8',
    crop: '#d9e2ee',
    hill: '#d3deed',
    plot: '#d7dce6',
    yard: '#ccd3df',
    runway: '#4c566a',
    apron: '#aab4c4',
    path: '#c3ccd9',
  },
  waterDeep: '#143a56',
  waterEdge: '#a9cfe0',
  bank: '#f7fafd',
  glint: '#9fd0e4',
  road: '#566279',
  roadMain: '#3b465d',
  roadPlanned: '#8d98ad',
  kerb: '#ffffff',
  paint: '#e8d9a0',
  tree: '#2f5f58',
  treeLight: '#4f7f70',
  treeTall: '#1f4b4a',
  shadow: 'rgba(52, 80, 142, 0.34)',
  paperWall: '#eee6da',
  window: '#3e5872',
  labelHalo: 'rgba(255, 255, 255, 0.95)',
  snow: '#fbfdff',
  snowShade: '#cfdcee',
  ice: '#cfe6f0',
};

export const MAP_WINTER_NIGHT: MapTokens = {
  ...MAP_NIGHT,
  land: '#3a4d80',
  landDeep: '#2e3f6d',
  area: {
    water: '#0a1c3c',
    park: '#38507c',
    beach: '#4e5676',
    square: '#4b5680',
    wharf: '#4b4a5e',
    wood: '#2b4068',
    field: '#435689',
    crop: '#374a7c',
    hill: '#324575',
    plot: '#35446f',
    yard: '#2f3d66',
    runway: '#1c2440',
    apron: '#33406a',
    path: '#4a5988',
  },
  waterDeep: '#061330',
  waterEdge: '#4a6da6',
  bank: '#5f74ab',
  glint: '#86a9e0',
  road: '#1b2545',
  roadMain: '#141c38',
  roadPlanned: '#28345c',
  kerb: '#6c80b6',
  paint: '#b99a5c',
  tree: '#1c3b50',
  treeLight: '#2a5162',
  treeTall: '#142f44',
  shadow: 'rgba(6, 12, 38, 0.46)',
  window: '#ffcf7d',
  snow: '#8a9fd4',
  snowShade: '#5b70ab',
  ice: '#5f82bd',
};

/**
 * Each district's colour. A district with a kit takes the kit's own accent
 * (`draw/kitDistricts.ts`); these are for the ones laid out and not built.
 */
export const DISTRICT_ACCENT: Readonly<Record<string, string>> = {
  'ring-road': '#d99a2b',
  'silk-walk': '#cf5f8d',
  lampside: '#7c55c7',
  'old-lanes': '#a4553b',
  'the-green': '#4c9b57',
  waterfront: '#2b8fb8',
  larkhill: '#a9b83a',
  hillcrest: '#5d86a0',
  'villa-estate': '#b98a3e',
  'airport-edge': '#5579b0',
  glasswharf: '#27a096',
};

export interface MapLight {
  readonly season: Season;
  /** 0 by day, 1 in the dark. */
  readonly night: number;
  /** 0 to 1: how dark it looks, which is sooner than it is night. Lamps go by this. */
  readonly dark: number;
  /** The street's own lamps are on (`LAMPS`), and every sheet has turned to ink. */
  readonly lamps: boolean;
  /** 0 to 1: the warm hour either side of sunset and sunrise. */
  readonly glow: number;
  /** 0 clear, 1 heavy cloud. */
  readonly cloud: number;
  readonly wet: boolean;
  readonly sleet: boolean;
  /** 0 to 1: how many rooms have somebody up in them, by the clock on the wall. */
  readonly awake: number;
}

export interface MapPalette {
  readonly light: MapLight;
  readonly tokens: MapTokens;
  /** Snow lies on whatever faces up and stands still. */
  readonly snowy: boolean;
  /** A colour of the world's own, as this hour lights it; `shade` is 1 facing the light. */
  readonly lit: (colour: string, shade?: number) => string;
}

const channel = (value: number): number => Math.max(0, Math.min(255, Math.round(value)));

function parse(colour: string): Rgb {
  const value = Number.parseInt(colour.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

const write = (rgb: Rgb): string =>
  `#${rgb.map((part) => channel(part).toString(16).padStart(2, '0')).join('')}`;

const blendRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Two hex colours, mixed. */
export const mix = (a: string, b: string, t: number): string =>
  write(blendRgb(parse(a), parse(b), t));

/** A hex colour at an opacity. */
export function fade(colour: string, alpha: number): string {
  const [r, g, b] = parse(colour);
  return `rgba(${String(r)}, ${String(g)}, ${String(b)}, ${alpha.toFixed(3)})`;
}

const RGBA = /rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/;

function mixToken(day: string, night: string, t: number): string {
  if (day.startsWith('#')) return mix(day, night, t);
  const a = RGBA.exec(day);
  const b = RGBA.exec(night);
  if (a === null || b === null) return t < 0.5 ? day : night;
  const at = (k: number): number => Number(a[k]) + (Number(b[k]) - Number(a[k])) * t;
  return `rgba(${String(channel(at(1)))}, ${String(channel(at(2)))}, ${String(channel(at(3)))}, ${at(4).toFixed(3)})`;
}

const step = (from: number, to: number, value: number): number => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The hours the light turns, by the light's own clock: well down by the time the lamps come on. */
const SUN = { dawn: 4.9, up: 6.7, down: 17.4, dark: 19.6 } as const;

/** Who is up, hour by hour: a city that goes to bed late and gets up in the dark. */
const UP: readonly (readonly [hour: number, share: number])[] = [
  [0, 0.46],
  [1, 0.24],
  [2, 0.11],
  [3, 0.05],
  [4.5, 0.05],
  [5.5, 0.2],
  [6.5, 0.55],
  [7.5, 0.7],
  [9, 0.5],
  [16, 0.5],
  [18, 0.86],
  [20, 1],
  [22, 0.92],
  [23, 0.7],
  [24, 0.46],
];

/** The share of rooms with somebody awake in them. Real time: the sun has no say in it. */
export function awakeAt(hour: number): number {
  const k = UP.findIndex(([at]) => at > hour);
  const [fromHour, from] = UP[k - 1] ?? [0, 0.46];
  const [toHour, to] = UP[k] ?? [24, 0.46];
  return from + ((to - from) * (hour - fromHour)) / (toHour - fromHour);
}

/**
 * The share of windows lit: rooms that are up, once it is dark enough to need
 * a lamp. A winter noon keeps a few on.
 */
export const roomsLit = ({ night, awake, season }: MapLight): number =>
  Math.max(season === 'winter' && night < 0.5 ? 0.13 : 0, Math.min(1, night * 1.8) * awake * 0.78);

/**
 * The light of a minute of the day. The season is the city's own unless one is
 * given, so every map is in the same weather as the street outside.
 */
export function lightAt(
  minuteOfDay: number,
  weather: WeatherId,
  season: Season = seasonNow(),
): MapLight {
  const clock = (((minuteOfDay / 60) % 24) + 24) % 24;
  /* The hour the city looks like: the street's own light clock, which runs ahead on a winter afternoon. */
  const hour = lightHour(clock, season === 'winter');
  const night = hour < 12 ? 1 - step(SUN.dawn, SUN.up, hour) : step(SUN.down, SUN.dark, hour);
  const sky = getWeather(weather);
  return {
    season,
    night,
    dark: night ** 0.45,
    lamps: hour >= LAMPS.onHour || hour < LAMPS.offHour,
    glow: Math.max(0, 1 - Math.abs(night - 0.5) * 2) * (1 - sky.tintStrength * 0.7),
    cloud: 1 - sky.sunScale,
    wet: isWetWeather(weather),
    sleet: weather === 'sleet',
    awake: awakeAt(clock),
  };
}

/** Words on the map are white from the minute the street's lamps come on. */
export const isDark = (light: MapLight): boolean => light.lamps;

const WARM: Rgb = [255, 158, 92];
const GREY: Rgb = [146, 160, 176];
/** What the sky lays on the snow between sunset and dark. */
const BLUE_HOUR: Rgb = [92, 104, 196];
const NIGHT_LIGHT: Rgb = [0.36, 0.43, 0.68];

export function paletteAt(light: MapLight): MapPalette {
  const snowy = light.season === 'winter';
  const day = snowy ? MAP_WINTER_DAY : MAP_DAY;
  const dark = snowy ? MAP_WINTER_NIGHT : MAP_NIGHT;
  /* Once the sun is down the blue comes fast; day and dark are where they were. */
  const wash = (colour: string, tint: Rgb = BLUE_HOUR): string => {
    if (!colour.startsWith('#')) return colour;
    const grey = blendRgb(parse(colour), GREY, light.cloud * 0.34 * (1 - light.night * 0.6));
    return write(blendRgb(grey, tint, light.glow * 0.24));
  };
  const token = (from: string, to: string): string => wash(mixToken(from, to, light.dark));
  const area = Object.fromEntries(
    (Object.keys(MAP_DAY.area) as AreaKind[]).map((kind) => [
      kind,
      token(day.area[kind], dark.area[kind]),
    ]),
  ) as Record<AreaKind, string>;
  /* What a player reads keeps its own colour whatever the sky does. */
  const marks: readonly string[] = [
    'route',
    'routeCase',
    'you',
    'car',
    'pin',
    'label',
    'labelHalo',
  ];
  const flat = Object.fromEntries(
    (Object.keys(MAP_DAY) as (keyof MapTokens)[]).flatMap((key) =>
      key === 'area'
        ? []
        : [
            [
              key,
              marks.includes(key) ? (isDark(light) ? dark : day)[key] : token(day[key], dark[key]),
            ],
          ],
    ),
  ) as unknown as Omit<MapTokens, 'area'>;
  const known = new Map<string, string>();
  const lit = (colour: string, shade = 1): string => {
    const key = `${colour}${shade.toFixed(2)}`;
    const seen = known.get(key);
    if (seen !== undefined) return seen;
    const base = parse(colour);
    const unlit: Rgb = [
      base[0] * NIGHT_LIGHT[0],
      base[1] * NIGHT_LIGHT[1],
      base[2] * NIGHT_LIGHT[2],
    ];
    const hour = blendRgb(base, unlit, light.dark);
    const turned: Rgb =
      shade > 1
        ? blendRgb(hour, [255, 250, 235], (shade - 1) * (1 - light.night * 0.7))
        : [hour[0] * shade, hour[1] * shade, hour[2] * (shade + (1 - shade) * 0.3)];
    /* The last of the sun is on what faces it, and the blue on everything else. */
    const out = wash(write(turned), shade > 0.95 ? WARM : BLUE_HOUR);
    known.set(key, out);
    return out;
  };
  return { light, tokens: { ...flat, area }, snowy, lit };
}
