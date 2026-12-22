/**
 * Real lights for the home camera's scenes: the lamps that are on, the moon
 * through the window, the bulb inside an open fridge.
 *
 * The flat's everyday light is the clock's (`TIME_OF_DAY`): a sun, a sky
 * fill and painted pools on the floor under every lamp. That holds up from
 * the play camera. A staged scene (the 3am gate scene, the founder's style
 * frames) is looked at for a minute from above, and there the painted pools
 * read as pale discs and the night as a dimmed day. So a staged scene turns
 * the pools off and lights itself with these instead (`docs/ART-DIRECTION.md`:
 * natural light, real shadows, atmosphere).
 *
 * Colours are hex; intensities are three's physical units for point and spot
 * lights (candela) and plain multipliers for the rest.
 */

export interface PracticalLamp {
  /** The flat object the bulb is in. */
  readonly objectId: string;
  /** Height of the bulb above the floor, in metres. */
  readonly height: number;
  readonly colour: string;
  readonly intensity: number;
  /** Metres to where the light gives out. */
  readonly reach: number;
  /** Whether it throws shadows. Each one costs a shadow pass, so few do. */
  readonly shadows: boolean;
}

export interface HomeLightLook {
  /** How much of the clock's sky fill and bounce is kept. */
  readonly fillScale: number;
  /** How much of the clock's sun (the moon, at night) is kept. */
  readonly sunScale: number;
  /** The key through the windows: a moon at night, a low sun by day. */
  readonly key: {
    readonly colour: string;
    readonly intensity: number;
    /** Where it comes from, relative to the middle of the flat, in metres. */
    readonly from: readonly [number, number, number];
    /** How soft the edges of its shadows are. Left out, 5: a hazy sun or a moon. */
    readonly softness?: number;
  };
  readonly lamps: readonly PracticalLamp[];
  /** The bulb inside an open fridge, scaled by how far the door is open. */
  readonly fridge: {
    readonly colour: string;
    readonly intensity: number;
    readonly reach: number;
    /** Spot cone half-angle, in degrees. */
    readonly cone: number;
    /**
     * How much of the cone is feathered, 0 to 1. The fridge casts no shadow
     * of its own: a small practical's shadow map threw hard, jagged pale
     * shapes across the floor, where a fridge gives a soft cool spill.
     */
    readonly penumbra: number;
  };
  /** The city's glow outside: how bright the lit windows across the street are. */
  readonly cityWindows: number;
}

/** 3am: moonlight, two lamps left on, and whatever the fridge lets out. */
export const NIGHT_HOME: HomeLightLook = {
  fillScale: 0.1,
  sunScale: 0,
  key: { colour: '#8fa9e6', intensity: 0.8, from: [-1.5, 8, -8] },
  lamps: [
    {
      objectId: 'lamp',
      height: 1.15,
      colour: '#ffb86b',
      intensity: 2.1,
      reach: 4.2,
      shadows: true,
    },
    {
      objectId: 'lamp-floor',
      height: 1.35,
      colour: '#ffbf7a',
      intensity: 1.7,
      reach: 4.5,
      shadows: false,
    },
    {
      objectId: 'cooker',
      height: 1.55,
      colour: '#ffc98a',
      intensity: 1.1,
      reach: 2.4,
      shadows: false,
    },
  ],
  fridge: { colour: '#cfe3ff', intensity: 8, reach: 4.2, cone: 62, penumbra: 1 },
  cityWindows: 1,
};

/** A winter afternoon: the clock's own light, with the lamps off. */
export const DAY_HOME: HomeLightLook = {
  fillScale: 0.85,
  sunScale: 1,
  /*
   * Morning sun, low and warm, through the street-side windows: long soft
   * patches across the boards (the showcase, 15 December).
   */
  key: { colour: '#ffe4c0', intensity: 1.2, from: [3.5, 6.5, -7] },
  lamps: [
    /* The strip under the wall shelf over the hob: a warm pool on the worktop. */
    {
      objectId: 'shelf-kitchen',
      height: 1.6,
      colour: '#ffd9a8',
      intensity: 0.9,
      reach: 2.6,
      shadows: false,
    },
  ],
  fridge: { colour: '#f3f8ff', intensity: 5, reach: 3.5, cone: 62, penumbra: 1 },
  cityWindows: 0.15,
};

/**
 * Eight in the morning, for a scene: a low warm sun in at the street-side
 * windows, long across the table and the boards, and the room behind it
 * still half asleep. The clock's own sun is in the east at that hour, where
 * the living room has no window, so left to it the room is only filled.
 */
export const MORNING_HOME: HomeLightLook = {
  ...DAY_HOME,
  fillScale: 0.64,
  sunScale: 0,
  key: { colour: '#ffb673', intensity: 5.2, from: [-4.2, 4.7, -9], softness: 1.6 },
};

/**
 * The dead of night, 1am to 5am (the 3am kitchen thief, COM-095). Every lamp
 * is off: the moon is at the window, the strip over the hob is the one warm
 * thing left on, and an open fridge is the key light.
 */
export const DEAD_OF_NIGHT_HOME: HomeLightLook = {
  ...NIGHT_HOME,
  lamps: [
    {
      objectId: 'shelf-kitchen',
      height: 1.6,
      colour: '#ffcf96',
      intensity: 0.55,
      reach: 2.2,
      shadows: false,
    },
  ],
};
