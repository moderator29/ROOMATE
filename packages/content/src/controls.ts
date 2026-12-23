/**
 * How the controls read a hand: the thumb stick, the keyboard and a gamepad.
 *
 * Tuning only. The machines that use these are in `apps/client/src/input`.
 */

/** The thumb stick on the glass. */
export const STICK = {
  /** Travel of the knob from the stick's centre, in pixels, for full tilt. */
  radiusPx: 38,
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

/** How a thumb is read that stays on the glass while the camera comes round (`input/heldThumb.ts`). */
export const STICK_HOLD = {
  /** A swing of more than this is a new direction, in degrees. */
  anew: 36,
  /** Less than this of the whole travel is a slip and no move, for a hand that is quiet: over two pixels. */
  slip: 0.06,
  /**
   * For a hand that trembles it is so many seconds of its own stirring more:
   * the slowest it has been of late, `hears` seconds at a time, forgotten over
   * `forgets` seconds. A new press is taken to stir at `unknown` travels a second.
   */
  stirred: 3,
  hears: 0.05,
  forgets: 10,
  unknown: 0.4,
  /**
   * Moved while it points within this of where he goes on the screen, in
   * degrees, the thumb means where it points. In the flat, thumbs steered seven
   * ways through the doors as they looked came through 187 times in 210 with
   * none of this, 192 at 30, and 205 at 60; past that it gains nothing.
   */
  meets: 60,
  /** He comes to a new line by this many degrees a second, so it is a turn and never a snap. */
  turnsBy: 900,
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
