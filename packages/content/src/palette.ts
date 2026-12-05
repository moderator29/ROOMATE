/**
 * The world palette, sampled from the green apartment references.
 * Mirrors docs/VISUAL_TARGET.md and the tokens in the client's stylesheet.
 * Tuning values live here, never inside system or component code.
 */

export const PALETTE = {
  wallGreen: '#7ba169',
  wallUpper: '#e8ead9',
  floorWood: '#c49a6e',
  floorPale: '#ddc9a8',
  trimWhite: '#f4f2e9',
  woodWarm: '#8a5a3b',
  fabric: '#cf5a44',
  plant: '#4f9a4a',
  accent: '#f0a92b',
  shadow: '#46503f',
} as const;

export type PaletteKey = keyof typeof PALETTE;

/** Light rig, from docs/VISUAL_TARGET.md. One directional and one hemisphere. */
export const LIGHTING = {
  hemisphere: { sky: '#eef1e4', ground: '#8d8c76', intensity: 1.1 },
  sun: {
    colour: '#fff6e2',
    intensity: 1.6,
    /** Position in metres, over the flat, from the south-east. */
    position: [14, 12, 10] as const,
  },
  contactShadow: { colour: '#46503f', opacity: 0.42, blur: 2.6 },
} as const;

/** Camera, from BUILD_SPEC "Apartment world spec". */
export const CAMERA = {
  fov: 35,
  /** Degrees below the horizon. */
  pitch: 50,
  /** Degrees around Y; the camera looks north-west. */
  yaw: -45,
  distanceMid: 14,
  distanceNear: 9,
  smoothingMs: 150,
} as const;

/** Movement, from BUILD_SPEC "Player controller, camera and input". */
export const MOVEMENT = {
  sneakSpeed: 1.0,
  walkSpeed: 2.2,
  runSpeed: 3.6,
  /** Collision circle radius in metres. */
  radius: 0.3,
  acceleration: 18,
  deceleration: 22,
  turnRateDegPerSec: 720,
  /** Joystick tilt above this runs. */
  runTilt: 0.9,
} as const;
