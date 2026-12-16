/**
 * What a home looks out on: the three window views (15 December).
 *
 * The founder sent three images for the views outside the flats
 * (`docs/refs/benchmark/2026-12-15-flat-views/`). They are reference only:
 * every view is built from our own parts, in our own palette, with no sign,
 * brand or landmark copied (view 2's real shop signs least of all).
 *
 * - `duplex-lane` (view 1): a curving lane of modern two-storey homes. Cream
 *   upper boxes over dark stone ground floors, black frames, glass
 *   balconies, clipped hedges, lawns and stone kerbs.
 * - `golden-boulevard` (view 2): low-rise stucco shops under tiled roofs on
 *   a planted boulevard, with warm café windows, street lamps and palms.
 * - `dusk-villas` (view 3): white villas with soft slab edges, glowing
 *   soffits, floor-to-ceiling glass, roof terraces, sculpted trees,
 *   grasses and purple beds.
 *
 * A view is two layers:
 * - the near one is real geometry across the street (`scene/outside/`):
 *   facades, hedges, trees, lamps;
 * - the far one is a painted horizon behind it, lit for the hour.
 *
 * Each interior picks a view on its own setting (`InteriorSetting.view` in
 * `building/surround.ts`): `town` keeps the Market Row terrace, and the
 * other three draw one of the views here.
 */

export type WindowViewId = 'duplex-lane' | 'golden-boulevard' | 'dusk-villas';

/** The four lights a view is drawn in, by the hour. */
export type ViewPhase = 'day' | 'golden' | 'dusk' | 'night';

export interface ViewSky {
  /** The sky at the top of the painted horizon, and at the horizon line. */
  readonly top: string;
  readonly horizon: string;
  /** The far roofs and tree line, cut against the sky. */
  readonly skyline: string;
  /** How much of the far skyline's windows are lit, 0 to 1. */
  readonly litWindows: number;
}

export interface WindowViewDef {
  readonly id: WindowViewId;
  /** For a picker or a debug read-out; never shown as a sign in the world. */
  readonly name: string;
  readonly sky: Readonly<Record<ViewPhase, ViewSky>>;
  /** The near houses across the street. */
  readonly house: {
    /** Metres along the street from one house to the next. */
    readonly pitch: number;
    readonly width: number;
    readonly depth: number;
    /** The ground floor and the floor above it, in metres. */
    readonly lower: number;
    readonly upper: number;
    /** How far the upper box oversails the lower one, towards the street. */
    readonly oversail: number;
    readonly lowerColour: string;
    readonly upperColour: string;
    /** The roof slab or parapet line. */
    readonly trim: string;
    readonly frame: string;
    /** A tiled pitched roof (the boulevard) rather than a flat slab. */
    readonly pitched?: string;
    /** Soffits under each slab edge that glow at dusk and night (the villas). */
    readonly soffit?: string;
    /** A hipped roof over the upper floor, in this colour, instead of a flat slab. */
    readonly hip?: string;
    /** Horizontal cladding boards across the upper floor's face. */
    readonly boards?: string;
    /** A chimney stack on every other house. */
    readonly chimney?: string;
  };
  /** Front gardens: lawn, hedge, the bed in front of it. */
  readonly garden: {
    readonly depth: number;
    readonly lawn: string;
    readonly hedge: string;
    readonly hedgeHeight: number;
    /** Ornamental grasses and flower beds in front of the hedge (villas). */
    readonly bed?: string;
  };
  readonly street: {
    readonly road: string;
    readonly kerb: string;
    readonly pavement: string;
    /** A planted median down the middle (the boulevard). */
    readonly median?: string;
  };
  readonly trees: {
    readonly spacing: number;
    readonly crown: string;
    readonly trunk: string;
    /** Palms on the boulevard: a tall bare trunk and a small crown. */
    readonly palm?: boolean;
  };
  /** The warm light in windows, porches and lamps once it is dark. */
  readonly glow: string;
  /** Share of the near houses' windows lit at night, 0 to 1. */
  readonly litAtNight: number;
}

const DUPLEX_LANE: WindowViewDef = {
  id: 'duplex-lane',
  name: 'The duplex lane',
  sky: {
    day: { top: '#7fa6d6', horizon: '#dfe8f1', skyline: '#8a9a8a', litWindows: 0 },
    golden: { top: '#7d93c4', horizon: '#f3d3a6', skyline: '#6f7a66', litWindows: 0.15 },
    dusk: { top: '#3e4f7e', horizon: '#c99b8c', skyline: '#3d4550', litWindows: 0.5 },
    night: { top: '#0f1630', horizon: '#2a3352', skyline: '#151a26', litWindows: 0.35 },
  },
  house: {
    pitch: 11,
    width: 8.4,
    depth: 8,
    lower: 3.1,
    upper: 3.2,
    oversail: 0.9,
    lowerColour: '#5b5650',
    upperColour: '#e8dcc8',
    trim: '#2b2d31',
    frame: '#1d1f22',
    hip: '#4f5560',
    boards: '#d6c8b2',
    chimney: '#8a6a58',
  },
  garden: { depth: 4.2, lawn: '#6f8f4e', hedge: '#4d6e38', hedgeHeight: 1.15 },
  street: { road: '#8d8f92', kerb: '#c9c6bf', pavement: '#b9b6ae' },
  trees: { spacing: 11, crown: '#5e8344', trunk: '#6b5443' },
  glow: '#ffd29a',
  litAtNight: 0.55,
};

const GOLDEN_BOULEVARD: WindowViewDef = {
  id: 'golden-boulevard',
  name: 'The golden boulevard',
  sky: {
    day: { top: '#6f9fd8', horizon: '#e7e4da', skyline: '#9a8f82', litWindows: 0 },
    golden: { top: '#5f78b0', horizon: '#f6c28a', skyline: '#7b6556', litWindows: 0.3 },
    dusk: { top: '#34416f', horizon: '#e09a74', skyline: '#4a3f45', litWindows: 0.6 },
    night: { top: '#0e1430', horizon: '#33304a', skyline: '#1a1822', litWindows: 0.5 },
  },
  house: {
    pitch: 12,
    width: 11,
    depth: 9,
    lower: 3.6,
    upper: 3.3,
    oversail: 0,
    lowerColour: '#e8dcc4',
    upperColour: '#efe4cf',
    trim: '#c9b79a',
    frame: '#3a3027',
    pitched: '#b8573f',
  },
  garden: { depth: 1.2, lawn: '#7a8f52', hedge: '#557a3c', hedgeHeight: 0.8 },
  street: { road: '#55575c', kerb: '#bdb7ab', pavement: '#c8bfb0', median: '#5f7f42' },
  trees: { spacing: 9, crown: '#4f7a3a', trunk: '#7a6250', palm: true },
  glow: '#ffc27a',
  litAtNight: 0.75,
};

const DUSK_VILLAS: WindowViewDef = {
  id: 'dusk-villas',
  name: 'The villas',
  sky: {
    day: { top: '#7ea8da', horizon: '#e6ecf2', skyline: '#9aa79a', litWindows: 0 },
    golden: { top: '#6d84bb', horizon: '#f0cfae', skyline: '#7d8577', litWindows: 0.2 },
    dusk: { top: '#4a5f93', horizon: '#c7b4c4', skyline: '#4c5264', litWindows: 0.55 },
    night: { top: '#121a38', horizon: '#2e3858', skyline: '#181d2b', litWindows: 0.4 },
  },
  house: {
    pitch: 15,
    width: 12,
    depth: 10,
    lower: 3.4,
    upper: 3.4,
    oversail: 1.4,
    lowerColour: '#e6ddd3',
    upperColour: '#f1ebe3',
    trim: '#f6f2ec',
    frame: '#2a2a2c',
    soffit: '#ffe2b0',
  },
  garden: {
    depth: 3.6,
    lawn: '#7c8b5c',
    hedge: '#4b6a3a',
    hedgeHeight: 0.7,
    bed: '#7e68b8',
  },
  street: { road: '#5c5f66', kerb: '#d5d0c8', pavement: '#cfc9c0' },
  trees: { spacing: 10, crown: '#6f8a4a', trunk: '#6d5a4a' },
  glow: '#ffd9a6',
  litAtNight: 0.6,
};

export const WINDOW_VIEWS: Readonly<Record<WindowViewId, WindowViewDef>> = {
  'duplex-lane': DUPLEX_LANE,
  'golden-boulevard': GOLDEN_BOULEVARD,
  'dusk-villas': DUSK_VILLAS,
};

/**
 * What an interior's windows look out on (wave 47, TIER-016):
 * - `town`: the Market Row terrace across the road;
 * - `boulevard`: view 2, Tower Quay's planted street of shops;
 * - `duplex-row`: view 1, the lane of two-storey homes;
 * - `villas`: view 3, white villas on planted verges.
 */
export type SettingView = 'town' | 'boulevard' | 'duplex-row' | 'villas';

const VIEW_STYLES: Readonly<Record<Exclude<SettingView, 'town'>, WindowViewId>> = {
  boulevard: 'golden-boulevard',
  'duplex-row': 'duplex-lane',
  villas: 'dusk-villas',
};

/**
 * The view each district's homes look out on, so the window shows the
 * street the player walks down (TIER-026). Keyed by the district's own
 * segment of a place id (`mainland/riverside/<district>/…`).
 */
export const DISTRICT_VIEWS: Readonly<Record<string, SettingView>> = {
  'market-row': 'town',
  'tower-quay': 'boulevard',
  larkhill: 'duplex-row',
};

/**
 * The town's own sky, for rooms that keep the terrace: the same four
 * lights, in the Row's warmer brick haze.
 */
export const TOWN_SKY: Readonly<Record<ViewPhase, ViewSky>> = {
  day: { top: '#7aa3d4', horizon: '#e4e6e4', skyline: '#9a8c80', litWindows: 0 },
  golden: { top: '#7088bd', horizon: '#f2cfa0', skyline: '#76665a', litWindows: 0.2 },
  dusk: { top: '#3b4a78', horizon: '#cf9c86', skyline: '#3f3d48', litWindows: 0.55 },
  night: { top: '#0f1630', horizon: '#2d3150', skyline: '#171a25', litWindows: 0.45 },
};

/**
 * The life in a view, the same for all four (TIER-020, 021, 023, 027).
 * Tuning only: the builders are in `apps/client/src/scene/outside/`.
 */
export const VIEW_LIFE = {
  /** Share of the town's windows lit once it is dark. */
  townLitAtNight: 0.45,
  /** A parked car every this many metres of kerb, with gaps by a hash. */
  carPitch: 7.5,
  /** Share of those kerb spaces that hold a car. */
  carShare: 0.6,
  /** A car: length, width, height. */
  car: [4.2, 1.8, 1.45] as const,
  /** Raccoons on the far pavement, out for a walk. */
  walkers: 3,
  /** From this storey up the view is roofs: the far towers and roof plant show. */
  highStorey: 8,
  /** The phone budget for everything outside one room (TIER-027). */
  budgetTriangles: 20_000,
} as const;

/** The house style a setting's view draws, or null for the town terrace. */
export function windowViewFor(view: SettingView | undefined): WindowViewDef | null {
  return view === undefined || view === 'town' ? null : WINDOW_VIEWS[VIEW_STYLES[view]];
}

/** The sky behind a view at this hour, the town's included. */
export function viewSky(view: SettingView | undefined, phase: ViewPhase): ViewSky {
  const def = windowViewFor(view);
  return def === null ? TOWN_SKY[phase] : def.sky[phase];
}

/** The light a view is drawn in at this hour of the day. */
export function viewPhase(hour: number): ViewPhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 21 || h < 5.5) return 'night';
  if (h < 7 || h >= 19.5) return 'dusk';
  if (h < 8.5 || h >= 17.5) return 'golden';
  return 'day';
}
