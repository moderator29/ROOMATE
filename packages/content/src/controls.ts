/**
 * How the controls read a hand: the thumb stick, the keyboard and a gamepad.
 *
 * Tuning only. The machines that use these are in `apps/client/src/input`.
 */

/** The thumb stick on the glass. */
export const STICK = {
  /** Travel of the knob from the stick's centre, in pixels, for full tilt. */
  radiusPx: 38,
  /**
   * How far past the rim a thumb goes before the centre comes along behind it,
   * in pixels. A thumb pushed to the rim trembles by up to six each way, and
   * towed by that the centre wandered: the push read 27 degrees wrong.
   */
  towPastPx: 15,
  /** Back by this much, in pixels, and the thumb has stopped going out. */
  towEndsPx: 2,
  /** How wide the knob is. The pad is drawn to hold it at full tilt. */
  knobPx: 46,
  /**
   * How far a thumb may wander before he moves at all. A thumb resting on
   * glass shifts three to five pixels without meaning to, whatever the size
   * of the stick, so this is never less than so many pixels.
   */
  deadPx: 5.2,
  /** Once running he keeps running down to this tilt, so the edge never chatters. */
  runKeepTilt: 0.8,
  /**
   * A thumb landing this close to the edge of the glass cannot push the whole
   * travel towards it, so the travel shortens to the room there is, but never
   * under this many pixels.
   */
  edgeRadiusPx: 22,
  /** A press this near a button was meant for the button, so the stick stays out of it. */
  clearOfKeysPx: 12,
} as const;

/**
 * When a thumb that stays on the glass is read against the picture again
 * (`input/heldThumb.ts`): how many degrees round it has to go, and how far on
 * the glass that has to be. Near the middle a tremble of a few pixels swings
 * it a long way round, so there the pixels are what counts.
 */
export const STICK_HOLD = {
  /** This far from where it was last read, it points somewhere new. */
  anew: { degrees: 36, px: 30 },
  /** And this far from where it has rested, for longer than `stays` seconds. */
  clear: { degrees: 16, px: 15 },
  stays: 0.04,
  /** Just read, nobody knows yet where it rests: until `young` seconds it takes more. */
  young: 0.5,
  clearYoung: { degrees: 24, px: 15 },
  /** Where it rests is the mean of this many seconds. */
  rests: 0.9,
} as const;

/**
 * How the stick stands on the glass. Move: under the thumb, and it follows.
 * Fixed: in its corner. Off: never drawn, and works as Move does.
 */
export const STICK_MODES = ['move', 'fixed', 'off'] as const;
export type StickMode = (typeof STICK_MODES)[number];

export const STICK_SIZES = ['small', 'medium', 'large'] as const;
export type StickSize = (typeof STICK_SIZES)[number];

/** Each size, as a share of the numbers in `STICK`. */
export const STICK_SCALE: Readonly<Record<StickSize, number>> = {
  small: 0.84,
  medium: 1,
  large: 1.24,
};

export const STICK_LOOKS = ['faint', 'clear', 'bold'] as const;
export type StickLook = (typeof STICK_LOOKS)[number];

/** How solid the stick is drawn, waiting and held: 0 is not there, 1 is solid. */
export const STICK_STRENGTH: Readonly<
  Record<StickLook, { readonly rest: number; readonly held: number }>
> = {
  faint: { rest: 0.28, held: 0.5 },
  clear: { rest: 0.55, held: 0.85 },
  bold: { rest: 0.85, held: 1 },
};

export const STICK_FEELS = ['gentle', 'even', 'quick'] as const;
export type StickFeel = (typeof STICK_FEELS)[number];

/**
 * What a push of the thumb is worth. `deadZone` and `fullAt` are shares of
 * the travel: nothing before the first, full tilt from the second. Above 1
 * the curve makes the middle gentler, so a slow walk is easy to hold.
 */
export const STICK_SHAPES: Readonly<
  Record<StickFeel, { readonly deadZone: number; readonly fullAt: number; readonly curve: number }>
> = {
  gentle: { deadZone: 0.17, fullAt: 1, curve: 1.6 },
  even: { deadZone: 0.14, fullAt: 0.92, curve: 1.2 },
  quick: { deadZone: 0.14, fullAt: 0.74, curve: 1 },
};

/** A gamepad, read through the browser's standard layout. */
export const GAMEPAD = {
  /** A worn stick rests off centre; inside this share of its travel it is at rest. */
  deadZone: 0.2,
  fullAt: 0.95,
  curve: 1.2,
  /** The right stick turns the camera this many degrees a second at full tilt. */
  orbitDegreesPerSecond: 150,
  tiltDegreesPerSecond: 40,
  /** A trigger held right down moves this many stops of the zoom ladder a second. */
  zoomStopsPerSecond: 1.4,
  /** A trigger pressed less than this is a finger resting on it. */
  triggerDeadZone: 0.12,
} as const;
