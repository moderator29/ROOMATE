/**
 * How the controls read a hand: the thumb stick, the keyboard and a gamepad.
 *
 * Tuning only. The machines that use these are in `apps/client/src/input`.
 */

/** The thumb stick on the glass. */
export const STICK = {
  /** Travel of the knob from where the thumb landed, in pixels, for full tilt. */
  radiusPx: 38,
  /**
   * The share of that travel a thumb may wander before he moves at all. A
   * thumb resting on glass shifts three to five pixels without meaning to.
   */
  deadZone: 0.16,
  /** Full tilt is reached this far out, so the last pixels are not a strain. */
  fullAt: 0.96,
  /** Above 1 the middle of the travel is gentler: a slow walk is easy to hold. */
  curve: 1.3,
} as const;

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
