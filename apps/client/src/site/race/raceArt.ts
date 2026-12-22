/**
 * What the race is drawn from: the street, the cast's strips and the
 * shopping, as `tools/stills/pack-race.ts` packed them. Every strip is one
 * row of frames of the game's own rig, on one scale. AVIF first, for its
 * weight; WebP where a browser has no AVIF.
 */

import type { Shopping } from './raceRules.ts';

const AT = '/media/landing/race';

export interface Strip {
  readonly frames: number;
  /** One frame, in pixels. */
  readonly box: readonly [number, number];
  /** His own spot on the ground, in that frame. */
  readonly foot: readonly [number, number];
}

/** Pixels to a metre in every strip. */
export const STRIP_METRE = 300;

export const STRIPS = {
  walk: { frames: 11, box: [507, 402], foot: [191, 396] },
  run: { frames: 11, box: [504, 378], foot: [187, 375] },
  stand: { frames: 1, box: [450, 404], foot: [133, 398] },
  steady: { frames: 1, box: [466, 404], foot: [149, 398] },
  fall: { frames: 8, box: [477, 473], foot: [161, 403] },
  pick: { frames: 7, box: [489, 384], foot: [172, 374] },
  lady: { frames: 11, box: [522, 406], foot: [206, 403] },
  ladyStands: { frames: 1, box: [417, 403], foot: [101, 400] },
} as const satisfies Readonly<Record<string, Strip>>;
export type StripName = keyof typeof STRIPS;

/** Metres covered in one turn of the strip: his stride, as the game walks it. */
export const STRIDE = { walk: 1.32, run: 2.32, lady: 1.32 } as const;

/**
 * The street, in one frame: `start` is the shop's end of the course and
 * `ground` the pavement he walks on, in metres from its left and top edges.
 */
export const STREET = { across: 20.27, down: 5.2, start: 3.2, ground: 3.5 } as const;

export interface Piece {
  readonly file: string;
  readonly wide: number;
  readonly high: number;
  /** Where it rides in the armful: ahead of the middle of it, and up. */
  readonly ahead: number;
  readonly up: number;
}

/** The armful, bottom to top. The eggs bridge the milk and a traffic cone. */
export const PIECES: Readonly<Record<Shopping, Piece>> = {
  cereal: { file: 'item-breakfast-cereal', wide: 0.308, high: 0.244, ahead: 0, up: 0 },
  bread: { file: 'item-bread-loaf', wide: 0.35, high: 0.155, ahead: 0.01, up: 0.242 },
  milk: { file: 'item-fresh-milk', wide: 0.117, high: 0.236, ahead: 0.09, up: 0.395 },
  cone: { file: 'item-cone', wide: 0.172, high: 0.222, ahead: -0.06, up: 0.395 },
  eggs: { file: 'item-eggs-dozen', wide: 0.283, high: 0.089, ahead: 0.02, up: 0.622 },
};

export interface Art {
  readonly street: CanvasImageSource;
  readonly lamp: CanvasImageSource;
  readonly strips: Readonly<Record<StripName, CanvasImageSource>>;
  readonly pieces: Readonly<Record<Shopping, CanvasImageSource>>;
}

function picture(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

const light = (name: string): Promise<HTMLImageElement> =>
  picture(`${AT}/${name}.avif`).catch(() => picture(`${AT}/${name}.webp`));

async function each<K extends string>(
  names: readonly K[],
  load: (name: K) => Promise<HTMLImageElement>,
): Promise<Record<K, HTMLImageElement>> {
  const made = await Promise.all(names.map(async (name) => [name, await load(name)] as const));
  return Object.fromEntries(made) as Record<K, HTMLImageElement>;
}

/** Everything, or nothing: half a race is worse than the still under it. */
export async function loadArt(upright: boolean): Promise<Art> {
  const [street, lamp, strips, pieces] = await Promise.all([
    light(upright ? 'street-tall' : 'street-wide'),
    picture(`${AT}/lamp.webp`),
    each(Object.keys(STRIPS) as StripName[], light),
    each(Object.keys(PIECES) as Shopping[], (name) => picture(`${AT}/${PIECES[name].file}.webp`)),
  ]);
  return { street, lamp, strips, pieces };
}
