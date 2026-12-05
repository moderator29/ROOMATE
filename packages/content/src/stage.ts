/**
 * The studio the raccoon is shown in.
 *
 * The character test is the founder's gate, so it is lit as a product shot
 * rather than as a model viewer: a graded sweep with a centre of light behind
 * the head, a warm rim that picks the fur edge off the background, and a
 * ground that carries a pool of light and a contact shadow and then falls
 * away into the backdrop with no edge to see.
 *
 * Every number the stage uses lives here. The colours are the shell's own
 * night and gold tokens, lifted or deepened, so the stage belongs to the
 * brand rather than to a renderer's defaults.
 */

/** The graded sweep behind the raccoon. One clip-space quad, no texture. */
export const STAGE_BACKDROP = {
  /** The centre of light, behind the head. Lifted from `--c-night-lift`. */
  core: '#574bad',
  /** The body of the sweep. The shell's `--c-night`. */
  mid: '#221a4a',
  /** The corners, deeper than `--c-night-deep` so the sweep has a floor. */
  edge: '#140f30',
  /** Where the centre of light sits, 0 at the bottom of the canvas, 1 at the top. */
  centreY: 0.62,
  /** Radius of the lit centre, in canvas heights. */
  coreRadius: 0.52,
  /** How far past the core the sweep keeps some of the lift. */
  falloff: 1.25,
  /**
   * A whisper of gold in the middle of the core, so the sweep shares a
   * pigment with the chain and the brand rather than reading as cold violet.
   */
  warmth: 0.12,
  warmColour: '#f5b427',
  /**
   * The sweep fades out over this fraction of the canvas at each edge, so it
   * melts into the panel behind it instead of ending in a rectangle.
   */
  feather: 0.08,
} as const;

/**
 * The ground. A disc, not a plane: it is painted with its own pool of light
 * and its own contact shadow and then its alpha runs out before its rim, so
 * there is never a horizon line where the floor stops.
 */
export const STAGE_GROUND = {
  /** Radius of the disc in metres. The raccoon is 1.1 m tall. */
  radius: 1.9,
  /** The lit floor under the feet. */
  pool: '#6b5bb8',
  /** What the floor settles to before it disappears. */
  rim: '#241c4e',
  /** How far the pool reaches, as a fraction of the radius. */
  poolRadius: 0.42,
  /** Where the disc starts to fade out, and where it is gone. */
  fadeFrom: 0.45,
  fadeTo: 0.98,
  /** The contact shadow, in metres from the point under the raccoon. */
  shadow: {
    /** The tight core under the toes. */
    coreRadius: 0.3,
    coreStrength: 0.72,
    /** The soft spread around it. */
    spreadRadius: 0.78,
    spreadStrength: 0.3,
    colour: '#120d2c',
    /** The shadow is squashed along z, as a low key light would throw it. */
    stretchZ: 1.25,
    /** How far behind the feet the shadow sits, away from the key, in metres. */
    offsetZ: 0.06,
  },
} as const;

/**
 * The light rig. Soft and even from the front, as the references are, with
 * one warm rim behind to cut the silhouette out of the backdrop and a weaker
 * kicker on the other side for the tail.
 */
export const STAGE_LIGHTS = {
  ambient: { sky: '#cdd4ff', ground: '#2b2356', intensity: 0.92 },
  key: {
    colour: '#fff4e2',
    intensity: 1.15,
    position: [2.1, 3.3, 3.0] as const,
  },
  rim: {
    colour: '#ffcb79',
    intensity: 2.6,
    position: [-2.7, 2.3, -3.2] as const,
  },
  /** The second edge, for the tail side. Cooler and much weaker. */
  kicker: {
    colour: '#9fb4ff',
    intensity: 1.0,
    position: [3.0, 1.5, -2.6] as const,
  },
  /**
   * A tiny environment, built once from the sweep's own colours, so the gold
   * has something to reflect. Without it metal renders black. It is 64 by 32
   * pixels, made on the processor at load and blurred once on the card: no
   * image to download and nothing rendered per frame.
   */
  env: {
    width: 64,
    height: 32,
    intensity: 0.85,
    /** Overhead, at the horizon and underfoot. */
    top: '#6a5cc0',
    horizon: '#2b2358',
    bottom: '#1a1540',
    /** The warm lobe the rim light leaves in the environment, for the gold. */
    lobeTightness: 6,
    lobeGain: 1.7,
  },
} as const;

/**
 * The raccoon's one material carries fur, cloth, gold and glass in a single
 * baked texture, so roughness and metalness are worked out per pixel from
 * the colour that was baked. These are the thresholds that sort them.
 */
export const STAGE_MATERIAL = {
  /** Fur and cloth: matte, as the references are. */
  furRoughness: 0.82,
  /** The chain. Gold is recognised by hue and saturation. */
  gold: {
    hueMin: 0.055,
    hueMax: 0.145,
    saturationMin: 0.45,
    valueMin: 0.3,
    roughness: 0.26,
    metalness: 0.92,
  },
  /** Sunglasses: all but black, and barely coloured. */
  lens: {
    valueMax: 0.12,
    saturationMax: 0.45,
    roughness: 0.14,
    metalness: 0.35,
  },
  /** How hard the sort edges are, so nothing beads along a texture seam. */
  softness: 0.06,
} as const;

/**
 * How the stage behaves when a screen opens it.
 *
 * The model used to pop in the instant it was measured. It now rises and
 * settles, and the raccoon turns slowly on the spot the whole time it is on
 * screen, the way a product shot turns: a rock between two three-quarter
 * views rather than a full spin, so the four angle buttons still mean
 * something and his face is never away from the camera for long.
 */
export const STAGE_SHOW = {
  /** Canvases shorter than this are picker cards: they get no sweep. */
  sweepMinHeight: 280,
  /** The settle on entry, in milliseconds, and how far he rises into it. */
  entryMs: 620,
  entryRise: 0.08,
  entryScale: 0.93,
  /** The turntable: how far it swings either side, in radians, and how slowly. */
  turntableRadians: 0.33,
  turntableSeconds: 16,
} as const;

/**
 * A single bone bent off the clip, in radians, in the bone's own space.
 */
export interface PoseBone {
  readonly bone: string;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
}

/**
 * What each raccoon does with the same idle clip.
 *
 * All three were generated from one rig and share three clips, so on the
 * picker they stood in the same neutral stance and read as three models
 * rather than three characters. Rather than pay for three more animations,
 * each one bends a handful of bones off the clip every frame: the clip still
 * breathes and swings underneath, the silhouette is the character's own.
 *
 * The angles are deliberately large. On a 390-wide phone the two unpicked
 * cards are about ninety pixels tall, and at that size a subtle pose is no
 * pose at all.
 */
export const STAGE_POSES: Record<string, readonly PoseBone[]> = {
  /** Runs the flat, pays for none of it: weight back, chest open, chin up. */
  boss: [
    { bone: 'mixamorig:Hips', x: 0.1 },
    { bone: 'mixamorig:Spine', x: -0.13 },
    { bone: 'mixamorig:Spine1', x: -0.1 },
    { bone: 'mixamorig:Neck', x: -0.12 },
    { bone: 'mixamorig:Head', x: -0.16 },
    { bone: 'mixamorig:LeftShoulder', z: -0.14 },
    { bone: 'mixamorig:RightShoulder', z: 0.14 },
    { bone: 'mixamorig:LeftArm', z: -0.22 },
    { bone: 'mixamorig:RightArm', z: 0.22 },
  ],
  /** Carries the flat: braced, arms in, shoulders up, head a shade down. */
  billpayer: [
    { bone: 'mixamorig:Spine', x: 0.06 },
    { bone: 'mixamorig:Spine1', x: 0.05 },
    { bone: 'mixamorig:Neck', x: 0.08 },
    { bone: 'mixamorig:Head', x: 0.05 },
    { bone: 'mixamorig:LeftShoulder', z: 0.16 },
    { bone: 'mixamorig:RightShoulder', z: -0.16 },
    { bone: 'mixamorig:LeftArm', z: 0.3 },
    { bone: 'mixamorig:RightArm', z: -0.3 },
    { bone: 'mixamorig:LeftForeArm', y: -0.35 },
    { bone: 'mixamorig:RightForeArm', y: 0.35 },
  ],
  /** Does nothing, ever: slouched, hips out, head lolling, arms hanging. */
  freeloader: [
    { bone: 'mixamorig:Hips', z: 0.11, x: -0.08 },
    { bone: 'mixamorig:Spine', x: 0.14, z: -0.08 },
    { bone: 'mixamorig:Spine1', x: 0.1, z: -0.05 },
    { bone: 'mixamorig:Neck', x: 0.12, z: 0.07 },
    { bone: 'mixamorig:Head', x: 0.1, z: 0.1 },
    { bone: 'mixamorig:LeftArm', z: -0.1, x: 0.18 },
    { bone: 'mixamorig:RightArm', z: 0.1, x: 0.18 },
  ],
};

/**
 * The raccoon standing still.
 *
 * The generated idle clip already swings the arms, the head and the hips, so
 * the body is not frozen. What it does not do is lift the chest or move the
 * weight from one foot to the other, which is what a still frame and a live
 * screen differ by. These add that on top, in metres and radians.
 */
export const STAGE_IDLE = {
  /** The chest rises and falls. */
  breathHeight: 0.011,
  breathSeconds: 4.4,
  /** The weight moves from one foot to the other, out of step with the breath. */
  shiftRoll: 0.021,
  shiftSeconds: 7.3,
  /** And the whole body drifts a little sideways with it. */
  shiftX: 0.013,
} as const;
