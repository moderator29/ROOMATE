/**
 * The home kit's shell: what a whole home says about its ceiling, its beams
 * and its light, once, so every room in it is built the same way.
 *
 * The light is real, not painted: a key through the windows and a few lamps
 * that belong to the room he is in. It is written for two moments, day and
 * evening, and `homeLightAt` blends them by the hour.
 */

import type { Grade } from '../render/look.js';

export interface LightLevels {
  /** How much of the clock's sky fill and bounce is kept. */
  readonly fill: number;
  /**
   * The fill taken towards this colour, by this share. A closed room at night
   * is lit from corner to corner by its own lamps off its own walls, and not
   * by the sky: left alone, everything out of a lamp's reach stood blue.
   */
  readonly fillTint?: { readonly colour: string; readonly share: number };
  /** How strongly the sky's own picture lights things (`scene.environmentIntensity`). */
  readonly reflection: number;
  /**
   * What the room's own walls throw back on whoever stands in it. Lamps are
   * over and behind him, so without it his face is a hole by evening. Left
   * out, he wears the sky's picture at `reflection`, as the furniture does.
   */
  readonly onBodies?: number;
  /**
   * How strongly the furniture drawn from models wears the room's own colours
   * (`HomeLight.room`), as its walls and its built pieces do. Left out, a model
   * has only the sky's picture, and at night that is next to nothing: a plant
   * out of reach of every lamp stood black in a warm room (24 December).
   */
  readonly onThings?: number;
  readonly key: {
    readonly colour: string;
    readonly intensity: number;
    /** Where it comes from, relative to the middle of the room, in metres. */
    readonly from: readonly [number, number, number];
  };
}

/** One lamp's light: a real light in the room, and the glow it leaves on things near it. */
export interface RoomLamp {
  readonly id: string;
  readonly room: string;
  /** The bulb, in metres. */
  readonly at: readonly [number, number, number];
  readonly colour: string;
  /** Candela in the evening, and in full daylight. */
  readonly evening: number;
  readonly day: number;
  /** Metres to where the light gives out. */
  readonly reach: number;
  /** A fire breathes; a bulb does not. How far it wanders, as a share. */
  readonly flicker?: number;
}

/** A soft patch of light on a surface, where a lamp too small to be a real light would leave one. */
export interface GlowPatch {
  readonly room: string;
  readonly at: readonly [number, number, number];
  /** Half its width and half its height, in metres. */
  readonly size: readonly [number, number];
  /** Which way the surface under it faces. */
  readonly faces: 'up' | 'down' | 'east' | 'south' | 'west' | 'north';
  readonly colour: string;
  readonly strength: number;
  /** The same at noon. Left out, about a fifth of it. */
  readonly day?: number;
}

/** A room as its own light sees it: overhead, around and underfoot. */
export interface RoomTones {
  readonly top: string;
  readonly horizon: string;
  readonly bottom: string;
}

/** A home's real light: the key through its windows and the lamps of each room, by day and in the evening. */
export interface HomeLight {
  /**
   * What the key's shadow covers while he is in a room, where that is more
   * than the room: a middle on the floor, and how far to each side of it,
   * below and above it the light's own view reaches, in metres.
   */
  readonly covers?: Readonly<
    Record<
      string,
      {
        readonly at: readonly [number, number];
        readonly across: number;
        readonly below: number;
        readonly above: number;
      }
    >
  >;
  readonly day: LightLevels;
  readonly evening: LightLevels;
  /**
   * The colours the finished picture is given in the evening. Left out, a room
   * wears the street's own night, which is moonlight: blue in every highlight,
   * and a warm lamp's ceiling with it.
   */
  readonly eveningGrade?: Grade;
  /**
   * What the furniture and the walls give back of the room itself: overhead,
   * around and underfoot. Left out, it is the green room the first flat was,
   * and by night half the light on a far wall is this (measured, 23 December).
   */
  readonly room?: RoomTones;
  /**
   * The same for the furniture drawn from models alone, in a home whose walls
   * keep the light they had. Left out, models wear `room`.
   */
  readonly things?: RoomTones;
  readonly lamps: readonly RoomLamp[];
  readonly glows: readonly GlowPatch[];
}

export interface HomeShell {
  /** Floor to ceiling, in metres, for this home alone. A room may say its own. */
  readonly ceiling: number;
  readonly ceilingColour: string;
  /** Timber under the ceiling: along z, one every `pitch` metres. */
  readonly beams?: {
    readonly pitch: number;
    readonly width: number;
    readonly depth: number;
    readonly colour: string;
  };
  /** Where the cat plays with her wool, and the way she bats it (radians, 0 is +z). */
  readonly cat?: { readonly at: readonly [number, number, number]; readonly facing: number };
  readonly light: HomeLight;
}

/** Real lamps drawn at once. Fixed, because the number of lights is compiled into every shader. */
export const ROOM_LAMPS_DRAWN = 5;

/** The hours the evening comes on and goes off between. */
export const EVENING_HOURS = { onFrom: 17, onBy: 19, offFrom: 6, offBy: 7.5 } as const;

/** How far into the evening the hour is: 0 is full day, 1 is lamps on. */
export function eveningShare(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const { onFrom, onBy, offFrom, offBy } = EVENING_HOURS;
  if (h >= onBy || h <= offFrom) return 1;
  if (h >= onFrom) return (h - onFrom) / (onBy - onFrom);
  if (h < offBy) return 1 - (h - offFrom) / (offBy - offFrom);
  return 0;
}

const between = (a: number, b: number, t: number): number => a + (b - a) * t;

export function mixHex(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const part = (shift: number): string =>
    Math.round(between((x >> shift) & 255, (y >> shift) & 255, t))
      .toString(16)
      .padStart(2, '0');
  return `#${part(16)}${part(8)}${part(0)}`;
}

/** The home's fill and key at an hour. */
export function homeLightAt(home: { readonly light: HomeLight }, hour: number): LightLevels {
  const { day, evening } = home.light;
  const t = eveningShare(hour);
  return {
    fill: between(day.fill, evening.fill, t),
    ...(evening.fillTint === undefined
      ? {}
      : {
          fillTint: {
            colour: evening.fillTint.colour,
            share: between(day.fillTint?.share ?? 0, evening.fillTint.share, t),
          },
        }),
    reflection: between(day.reflection, evening.reflection, t),
    ...(day.onThings === undefined || evening.onThings === undefined
      ? {}
      : { onThings: between(day.onThings, evening.onThings, t) }),
    ...(day.onBodies === undefined || evening.onBodies === undefined
      ? {}
      : { onBodies: between(day.onBodies, evening.onBodies, t) }),
    key: {
      colour: mixHex(day.key.colour, evening.key.colour, t),
      intensity: between(day.key.intensity, evening.key.intensity, t),
      from: [
        between(day.key.from[0], evening.key.from[0], t),
        between(day.key.from[1], evening.key.from[1], t),
        between(day.key.from[2], evening.key.from[2], t),
      ],
    },
  };
}

/** One lamp's candela at an hour. */
export function lampAt(lamp: RoomLamp, hour: number): number {
  return between(lamp.day, lamp.evening, eveningShare(hour));
}
