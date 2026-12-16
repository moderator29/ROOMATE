/**
 * The wayfinding sign kit: one family of signs for every place in ROOMATE
 * (stations first, then the airport, the mall and the street).
 *
 * Real places are signed with numbers and directions everywhere and the
 * brand almost nowhere: a platform number, an exit number with where it
 * comes out, an arrow, a pictogram. This file is that language as data:
 * the tones (ground and ink), the shapes a sign is built as, the pictograms
 * the kit draws, and the type sizes. The client draws every face of a place
 * into one atlas and every sign body as one batch
 * (`apps/client/src/world/wayfinding/`), so a fully signed station costs a
 * handful of draw calls.
 *
 * Words are short plain English, numerals and pictograms carry the rest
 * (DECISIONS, 14 December, D-012). No country's colours, no real operator.
 */

/** What a sign is for, which sets its ground and ink. */
export type SignTone =
  /** Ways out: dark ground, warm yellow. Read first in every place. */
  | 'exit'
  /** Platforms, gates and trains: deep navy ground, white ink. */
  | 'platform'
  /** Facilities: toilets, lifts, help, tickets. Slate ground, white ink. */
  | 'service'
  /** Street name plates and stop names. */
  | 'street'
  /** Paint on the floor: white, no ground. */
  | 'paint'
  /** Paint on the floor that matters: yellow, no ground. */
  | 'paintWarn'
  /** Lettering on a vehicle's body: no ground, charcoal ink. */
  | 'livery'
  /** A dot-matrix board: near-black ground, amber ink. */
  | 'led';

/** The shapes a sign is built as. */
export type SignShape =
  /** Hung from the ceiling on two rods, read from both sides. */
  | 'hanging'
  /** Out from a wall or column on a bracket, read along a corridor. */
  | 'blade'
  /** Flat on a wall, one face. */
  | 'wall'
  /** A free-standing pillar, a face front and back. */
  | 'totem'
  /** Painted on the floor. */
  | 'floor'
  /** A small plate on a post (street names, stop flags). */
  | 'plate';

/** The pictograms the kit draws: our own, plain strokes and fills, Lucide-simple. */
export const PICTOGRAMS = [
  'train',
  'exit',
  'stairsUp',
  'stairsDown',
  'lift',
  'escalator',
  'toilets',
  'accessible',
  'info',
  'ticket',
  'bus',
  'taxi',
  'plane',
  'shop',
  'coffee',
  'help',
  'gate',
  'checkIn',
  'security',
  'baggage',
  'phone',
  'priority',
  'walk',
] as const;
export type PictoId = (typeof PICTOGRAMS)[number];

/** Which way an arrow points, as read by someone facing the sign. */
export type SignArrow =
  'ahead' | 'left' | 'right' | 'back' | 'aheadLeft' | 'aheadRight' | 'down' | 'up';

/** One row of a directory panel: a badge, a pictogram, a name, a distance or arrow. */
export interface SignRow {
  readonly badge?: string;
  readonly picto?: PictoId;
  readonly label: string;
  /** Right-aligned: a distance ("180 m") or a short note. */
  readonly value?: string;
  readonly arrow?: SignArrow;
}

/** What one face of a sign says. Everything is optional except the tone. */
export interface SignFace {
  readonly tone: SignTone;
  /** A number or short code in a badge (platform "3", exit "2", gate "B12"). */
  readonly badge?: string;
  /** Colour of the badge's ground, when it is a line's colour. */
  readonly badgeColour?: string;
  readonly pictos?: readonly PictoId[];
  readonly label?: string;
  /** A second, smaller line under the label. */
  readonly sub?: string;
  readonly arrow?: SignArrow;
  /** Draw the arrow at the start (left) instead of the end. */
  readonly arrowFirst?: boolean;
  /** A thin stripe along the foot in a line's colour. */
  readonly stripe?: string;
  /** A directory: rows under a title (the label), instead of one line. */
  readonly rows?: readonly SignRow[];
}

/** A sign placed in a place's own frame (metres, y up). */
export interface PlacedSign {
  readonly kind: SignShape;
  /** The middle of the face. For a floor sign, the middle of the paint at floor height. */
  readonly at: readonly [number, number, number];
  /** Turn about the vertical; 0 faces +z (the front face looks toward +z). */
  readonly turn?: number;
  /** Width and height of the face, metres. Defaults by kind. */
  readonly size?: readonly [number, number];
  readonly face: SignFace;
  /** The other side, for hanging, blade and totem signs. Defaults to the front again. */
  readonly back?: SignFace;
  /** For a hanging sign, the height its rods go up to. */
  readonly hangTo?: number;
  /** Just the face, no frame, rods or post: lettering on a body or a screen set in a wall. */
  readonly bare?: boolean;
}

/**
 * Ground, ink and accent of each tone, linear-ish sRGB hexes. The only place
 * sign colours are written; components read them from here.
 */
export const SIGN_TONES: Readonly<
  Record<
    SignTone,
    { readonly ground: string | null; readonly ink: string; readonly accent: string }
  >
> = {
  exit: { ground: '#1b1d20', ink: '#f6c63a', accent: '#f6c63a' },
  platform: { ground: '#183457', ink: '#ffffff', accent: '#f6c63a' },
  service: { ground: '#33404c', ink: '#ffffff', accent: '#9fd3c7' },
  street: { ground: '#1d4a3c', ink: '#ffffff', accent: '#ffffff' },
  paint: { ground: null, ink: '#f4f4ef', accent: '#f4f4ef' },
  paintWarn: { ground: null, ink: '#ecc52b', accent: '#ecc52b' },
  livery: { ground: null, ink: '#24313a', accent: '#24313a' },
  led: { ground: '#0d0f10', ink: '#ffb12e', accent: '#ffb12e' },
};

/** The sign bodies: frame, rods and posts. */
export const SIGN_BODY = {
  frame: '#2a2d31',
  /** How far the frame stands proud of the face all round, metres. */
  lip: 0.04,
  /** The depth of a hanging or blade sign's box. */
  depth: 0.12,
  rod: 0.025,
  post: 0.07,
  /** A blade sign stands this far off its wall. */
  bracket: 0.12,
} as const;

/** Default face size by kind, metres: width, height. */
export const SIGN_SIZES: Readonly<Record<SignShape, readonly [number, number]>> = {
  hanging: [2.6, 0.62],
  blade: [1.1, 0.42],
  wall: [1.6, 0.5],
  totem: [0.9, 1.9],
  floor: [0.8, 0.8],
  plate: [0.9, 0.22],
};

/**
 * The type scale, as fractions of a face's height (a single-line sign) or of
 * a row's height (a directory). One scale, every sign.
 */
export const SIGN_TYPE = {
  label: 0.5,
  labelWithSub: 0.4,
  sub: 0.24,
  badge: 0.64,
  /** Pixels per metre the atlas draws faces at, and the most any face may take. */
  pxPerM: 300,
  maxFacePx: 1024,
  /** Rows a directory panel fits per metre of height. */
  rowsPerM: 4.2,
  font: '"Inter", "Helvetica Neue", Arial, sans-serif',
} as const;

/** A face's size in metres, by its sign's kind when it does not give one. */
export function signSize(sign: PlacedSign): readonly [number, number] {
  return sign.size ?? SIGN_SIZES[sign.kind];
}

/** Rounded the way signs round a walk: to 10 m under 500 m, else to 50 m. */
export function signDistance(metres: number): string {
  const step = metres < 500 ? 10 : 50;
  const rounded = Math.max(step, Math.round(metres / step) * step);
  return rounded >= 1000 ? `${(rounded / 1000).toFixed(1)} km` : `${rounded} m`;
}
