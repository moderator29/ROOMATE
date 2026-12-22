/**
 * The studio the raccoon is shown in.
 *
 * The character test is the founder's gate, so it is lit as a product shot
 * rather than as a model viewer: a graded sweep with a centre of light behind
 * the head, a warm rim that picks the fur edge off the background, and a
 * ground that carries a pool of light and a contact shadow and then falls
 * away into the backdrop with no edge to see.
 *
 * Every number the stage uses lives here. The colours are the interface's
 * neutral base (DECISIONS, 14 December 19:00: charcoal surfaces, the world
 * supplies the colour), lifted or deepened, so the raccoon's own fur and
 * clothes are the only colour on the stage.
 */

/** The graded sweep behind the raccoon. One clip-space quad, no texture. */
export const STAGE_BACKDROP = {
  /** The centre of light, behind the head. Lifted from `--c-night-lift`. */
  core: '#4a4b52',
  /** The body of the sweep. The shell's `--c-night-lift`. */
  mid: '#1f2125',
  /** The corners, deeper than `--c-night-deep` so the sweep has a floor. */
  edge: '#0d0e10',
  /** Where the centre of light sits, 0 at the bottom of the canvas, 1 at the top. */
  centreY: 0.62,
  /** Radius of the lit centre, in canvas heights. */
  coreRadius: 0.52,
  /** How far past the core the sweep keeps some of the lift. */
  falloff: 1.25,
  /**
   * A whisper of warmth in the middle of the core, so the sweep shares a
   * pigment with the chain rather than reading as a cold grey card.
   */
  warmth: 0.12,
  warmColour: '#e8b54a',
  /**
   * The colour of the panel the canvas sits in. The sweep runs into it at
   * its own edges over this fraction of the canvas, so the quad never shows
   * a rectangle, and it does it in colour rather than in alpha: a
   * transparent backdrop would be sorted after the raccoon and painted over
   * the top of him.
   */
  panel: '#1f2125',
  feather: 0.2,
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
  pool: '#5a5b62',
  /** What the floor settles to before it disappears. */
  rim: '#1f2125',
  /** How far the pool reaches, as a fraction of the radius. */
  poolRadius: 0.42,
  /** Where the disc starts to fade out, and where it is gone. */
  fadeFrom: 0.22,
  fadeTo: 1.0,
  /** The contact shadow, in metres from the point under the raccoon. */
  shadow: {
    /** The tight core under the toes. */
    coreRadius: 0.26,
    coreStrength: 0.82,
    /** The soft spread around it. */
    spreadRadius: 0.62,
    spreadStrength: 0.34,
    colour: '#070809',
    /** The shadow is squashed along z, as a low key light would throw it. */
    stretchZ: 1.25,
    /** How far behind the feet the shadow sits, away from the key, in metres. */
    offsetZ: 0.06,
  },
} as const;

/**
 * The two sets a raccoon can stand on in the interface, one per ground of
 * the design system (`docs/design/SYSTEM.md`): a daylight sweep and an ink
 * one, in the interface's own palette, so the stage reads as a lit place
 * that belongs to the screen round it. `panel` is the colour the sweep melts
 * into at its edges and must be the ground's sunken surface.
 */
export const STAGE_SETS = {
  day: {
    sweep: { core: '#ffffff', mid: '#e9f0f8', edge: '#d3dfee', panel: '#e6edf6', warm: '#ffd467' },
    ground: { pool: '#ffffff', rim: '#dbe5f1', shadow: '#4a5670', strength: 0.62 },
    place: { door: '#ffffff', floor: '#cfdbea' },
  },
  ink: {
    sweep: { core: '#33477f', mid: '#16244a', edge: '#050a17', panel: '#050a17', warm: '#ffc02e' },
    ground: { pool: '#3a4f8a', rim: '#101b3a', shadow: '#02050c', strength: 0.8 },
    place: { door: '#2c3f75', floor: '#0a1226' },
  },
} as const;

export type StageSet = keyof typeof STAGE_SETS;

/**
 * The moving-in set (22 December): the hall of the flat on the evening he
 * arrives. An ink wall, oak boards, the front door open on a lit landing with
 * the stairs going up, his boxes still taped shut. It is a stage set, not a
 * room of the game: nothing here is walked on.
 *
 * One lamp does the work. It hangs on the landing, behind him and to his
 * side, and its light comes through the doorway and nowhere else: along the
 * boards, round his edge, and past him as his shadow.
 *
 * Metres, with the raccoon standing at the origin and facing the camera.
 */
export const STAGE_HOME = {
  /** The landing's light as it comes through the door. */
  light: {
    /** Where it stands for what it lights and shades in the hall. */
    from: [2.35, 2.75, -3.35] as const,
    colour: '#ffb765',
    /**
     * On the boards and the boxes. On him it is only a breath: a hard light
     * from straight behind lights the turned-under tips of his fur, which
     * show as a dotted line round every tuft. His edge is `onHim.rim`.
     */
    onSet: 6.4,
    onRaccoon: 0.8,
    /** The cone it is cast in, and the size of its one shadow map. */
    angle: 0.86,
    shadowMap: 1024,
    /** A shadow's edge in shadow-map pixels: at the thing that throws it, and per metre away. */
    edge: 1.2,
    edgePerMetre: 9,
  },
  /**
   * The studio's four lights as they are in this hall: the front of him goes
   * from the lamp's warmth on one side to the evening's blue on the other.
   */
  onHim: {
    ambient: { sky: '#eef0ff', ground: '#c99a68', intensity: 2.35 },
    key: { colour: '#ffe1b4', intensity: 3.1, position: [3.0, 2.7, 2.3] as const },
    rim: { colour: '#ffb765', intensity: 3.4, position: [3.4, 2.0, -0.55] as const },
    kicker: { colour: '#6f8dff', intensity: 1.9, position: [-3.2, 1.6, -0.35] as const },
  },
  /**
   * How much of the hall's light one raccoon takes, where the same for all is
   * wrong for him: `all` scales the front light so white cloth keeps its
   * folds, `face` adds a small soft light on the face alone. It is light, so
   * his own colours are never touched.
   */
  lightFor: {
    boss: { all: 1.12, face: 4.4 },
    musician: { all: 1, face: 1 },
    /* White cloth, white shoes: held under white. Measured over all eighteen on this stage. */
    billpayer: { all: 0.7, face: 0 },
    techbro: { all: 0.82, face: 0 },
    shopkeeper: { all: 0.86, face: 0 },
    cryptodegen: { all: 0.92, face: 0 },
    nurse: { all: 0.88, face: 0 },
    server: { all: 0.9, face: 0 },
    influencer: { all: 0.92, face: 0 },
  } as Readonly<Record<string, { readonly all: number; readonly face: number }>>,
  face: {
    colour: '#ffe6c4',
    from: [1.1, 1.55, 2.6] as const,
    at: [0, 1.22, 0.2] as const,
    angle: 0.13,
  },
  /**
   * A little from beside the lens into the doorway, for him alone: with only
   * the stairs' light behind him, the side of him we see came in black. It is
   * narrow, so it has let go of him by the time he is on his mark.
   */
  arriving: {
    colour: '#ffe1c0',
    from: [0.1, 1.5, 3.4] as const,
    at: [0.95, 0.75, -1.6] as const,
    angle: 0.15,
    strength: 2.6,
  },
  /** What moves in the hall besides him. Metres, seconds and radians. */
  alive: {
    dust: {
      count: 60,
      size: 2.6,
      strength: 0.75,
      from: [-0.95, 0.1, -1.2] as const,
      to: [1.15, 1.7, -0.25] as const,
    },
    glow: { size: 1.5, strength: 0.55, swell: 0.035, rate: 1.7 },
    box: { first: 5.2, every: 8.5, for: 0.9, twist: 0.13, tilt: 0.06, hop: 0.028 },
    /** A box with nothing in it jumps as he stops beside it. */
    empty: { for: 0.62, up: 0.11 },
    /** The meter's wheel: turns a second when nothing is on, and when he is looking. */
    meter: { idle: 0.12, runs: 1.9 },
    /** Somebody going up the stairs, seen only as a shadow on the wall. */
    passer: { first: 2.5, every: 14, for: 4.2 },
  },
  /**
   * One raccoon gives way to the next. The new one comes in at the front door
   * and runs to his mark; the one who was here is already off into the flat,
   * past his boxes. `from` is behind the wall, out of sight of any screen.
   * Metres, seconds and radians.
   */
  run: {
    from: [-0.02, -3.58] as const,
    /**
     * He waits at the back of the landing, behind the hall's own wall, where
     * no screen however wide can see him, and comes out from behind the
     * doorpost nearly face on. From the stairs' side, or straight along the
     * landing, he leans half a metre ahead of his own feet and an upright
     * phone cuts him in half; the doorway's near side is all the room there is.
     */
    inBy: [
      [0.7, -2.2],
      [0.62, -1.15],
      [0, 0],
    ] as const,
    /** The way he faces as he sets off: along the first of it. */
    setsOff: 0.47,
    outBy: [
      [-0.5, 0.36],
      [-3.4, 0.46],
    ] as const,
    /** Gone: out past the edge of the widest stage. */
    outAt: -3,
    /** Past this he is in front of the big box, and what is written on it can change. */
    hidesBox: -0.22,
    speed: 4.8,
    push: 26,
    brake: 13,
    corner: 0.16,
    close: 0.012,
    squareUp: 0.42,
    turnStiffness: 190,
    turnDamping: 23,
    longestFrame: 0.1,
    /** How far he leans into it at full speed, and the give in his knees as he stops. */
    lean: 0.16,
    settle: { seconds: 0.34, squash: 0.045 },
    /** How wide a berth he needs, tail and all: two bodies, a body and a box. */
    berth: 0.42,
    /** The soonest one hand-over can follow another: a thumb run along the tray. */
    between: 0.35,
  },
  /**
   * Ground one full cycle of each raccoon's run clip covers, in metres, and
   * how long the clip takes. Measured off the shipped models by lane
   * `d22-walk` (`STRIDES` in `packages/content/src/gait/strides.ts` there);
   * read from that table instead once it is on the base.
   */
  runCycle: {
    seconds: 0.7,
    metres: {
      boss: 1.378,
      billpayer: 1.776,
      freeloader: 1.817,
      bosslady: 1.891,
      landlord: 1.61,
      cryptodegen: 1.764,
      nightowl: 1.863,
      gymbro: 2.029,
      rider: 1.867,
      shopkeeper: 1.344,
      cook: 1.452,
      server: 1.525,
      caretaker: 1.537,
      meterreader: 1.972,
      nurse: 1.911,
      student: 1.894,
      influencer: 1.902,
      musician: 1.706,
      techbro: 2.027,
      banker: 1.949,
    } as Readonly<Record<string, number>>,
  },
  /** How he looks at a thing: a spring, so he leads in, arrives and settles. */
  look: { stiffness: 62, damping: 11.5, spine: 0.3, neck: 0.3, head: 0.4, most: 1.05, dip: 0.09 },
  spots: {
    box: [-0.95, 0.35, -0.2] as const,
    socks: [-1.0, 0.75, -0.25] as const,
    meter: [-1.25, 1.15, -0.55] as const,
    stairs: [1.3, 1.5, -0.35] as const,
  },
  /** What the hall has of its own: evening blue from above, warmth off the boards. */
  hall: {
    sky: '#5f76c4',
    ground: '#8a5a34',
    ambient: 0.5,
    /** The soft light on this side of the wall, from beside the lens. */
    fill: '#ffe2bd',
    fillFrom: [1.4, 2.2, 3.2] as const,
    fillStrength: 0.42,
  },
  /** The landing: a warm globe in its own small room. */
  landing: {
    lamp: [0.86, 1.74, -2.5] as const,
    lampRadius: 0.1,
    lampColour: '#fff1cf',
    glow: '#ffc06a',
    ambient: 0.22,
    strength: 2.7,
    wall: '#e8cba6',
    /** The same sage panelling he waited in front of at the door of 3B. */
    panelling: '#7d9a6c',
    rail: '#f3e7d2',
    dado: 0.98,
    left: 0.2,
    right: 1.95,
    back: -5.5,
    ceiling: 3.1,
  },
  /** The flight up: its first riser, one step, and how many are drawn. */
  stair: {
    left: 0.86,
    width: 1.0,
    z: -2.95,
    rise: 0.17,
    going: 0.27,
    steps: 10,
    tread: '#8a5528',
    riser: '#f4e6cd',
    runner: '#6e262c',
    runnerEdge: '#f0c869',
    runnerWidth: 0.56,
    rail: '#5a3216',
    post: '#f4e6cd',
    string: '#f4e6cd',
    railHeight: 0.74,
  },
  wall: {
    z: -1.45,
    thick: 0.12,
    width: 14,
    height: 4.2,
    colour: '#33498c',
    /** The panelling below its rail is the deeper paint. */
    panelling: '#273a75',
    dado: 1.22,
    panel: 0.52,
    /** Where the last tenant's picture hung: the paint under it never saw the sun. */
    patch: { at: [-0.1, 1.83] as const, size: [0.66, 0.36] as const },
  },
  skirting: { height: 0.16, depth: 0.04, colour: '#5168b0' },
  /** The open doorway: its middle, width and height, and its joinery. */
  door: {
    x: 0.86,
    width: 0.92,
    height: 2.24,
    /** The moulding round it, as a profile: across it from the opening, and out from the wall. */
    moulding: [
      [0, 0.012],
      [0.004, 0.034],
      [0.016, 0.046],
      [0.028, 0.04],
      [0.034, 0.026],
      [0.074, 0.032],
      [0.082, 0.05],
      [0.1, 0.056],
      [0.108, 0.044],
      [0.11, 0],
    ] as const,
    frame: 0.11,
    frameColour: '#ffe9c9',
    leaf: '#4b4340',
    brass: '#e6b04a',
    keep: { y: 0.98, size: [0.034, 0.13, 0.012] as const },
  },
  floor: {
    size: 14,
    plank: 0.13,
    board: 1.35,
    light: '#a8713d',
    dark: '#74481f',
    /** How much the boards shine back at the lens where the light falls. */
    shine: 0.5,
  },
  /**
   * The dark under each foot, in metres from the line heel to toe. Warm: it
   * is on oak. `trail` is the start of his long shadow, drawn out from the
   * foot along the lamp's light, so the two are one shadow.
   */
  contact: {
    colour: '#170b04',
    tight: { radius: 0.15, strength: 0.95 },
    soft: { radius: 0.3, strength: 0.42 },
    trail: { x: -0.23, z: 0.33, radius: 0.13, strength: 0.6 },
    /** How far the toes reach past the toe joint, as a share of the foot. */
    toes: 0.6,
  },
  mat: {
    at: [0.61, -0.36],
    size: [0.48, 0.44],
    turn: 0.05,
    colour: '#a37c4b',
    edge: '#2a1c10',
    words: ['WIPE', 'PAWS'],
  },
  /**
   * His boxes: middle on the floor, size, a turn in radians, and what he
   * wrote on it. The big one says what `STAGE_ARRIVALS` gives him to say.
   */
  boxes: [
    { at: [-0.66, -0.72], size: [0.46, 0.42, 0.42], turn: 0.1, his: true },
    {
      at: [-0.66, -0.74],
      size: [0.36, 0.26, 0.34],
      turn: -0.1,
      on: 0.42,
      words: 'SOCKS',
      occupied: true,
    },
    { at: [-0.54, -1.18], size: [0.34, 0.46, 0.3], turn: 0.1 },
    { at: [-2.1, -0.9], size: [0.6, 0.44, 0.5], turn: -0.3, words: 'NOT MINE' },
    { at: [2.3, -0.7], size: [0.5, 0.4, 0.46], turn: -0.4, words: 'MISC.' },
    { at: [2.26, -0.72], size: [0.36, 0.3, 0.34], turn: 0.2, on: 0.4 },
  ],
  /**
   * His name, on the nail the last tenant's picture hung from. It swings a
   * little as it goes up and whenever it is changed.
   */
  sign: {
    nail: [-0.1, 1.965, -1.43] as const,
    size: [0.58, 0.27, 0.02] as const,
    drop: 0.05,
    frame: '#8a5528',
    paper: '#f6ecd8',
    ink: '#1c2a55',
    says: 'LIVES HERE',
    swing: { knock: 1.9, stiffness: 58, damping: 3.6 },
  },
  /**
   * Moving in: he crouches to his boxes, comes up with both of them, and goes
   * out at the front door the way he came. Metres and seconds.
   */
  leave: {
    toBoxes: [[-0.2, -0.26]] as const,
    /** Facing the boxes, in radians. */
    facing: -2.35,
    reach: 0.2,
    lift: 0.3,
    /** Where the big box rides: ahead of him, and off the floor. */
    ahead: 0.44,
    height: 0.33,
    crouch: 0.13,
    outBy: [
      [0.5, -0.5],
      [0.87, -1.15],
      [0.89, -2.02],
      [2.1, -2.1],
    ] as const,
    outAt: 1.75,
    /** On a phone that cannot keep up, the player is not made to wait for him. */
    longest: 2.6,
  },
  /** What he did it with, still on the boards: a roll of tape and the marker. */
  roll: { at: [-0.6, 0.02], out: 0.075, core: 0.045, wide: 0.05 },
  pen: { at: [-0.4, 0.12], long: 0.14, thick: 0.011, turn: 0.7, cap: '#c8322b' },
  /** The timber the hooks are screwed to. */
  rail: { at: [-0.77, 1.47, -1.44], size: [0.6, 0.09, 0.022], colour: '#a8713d' },
  card: '#c49a66',
  cardEdge: '#e4c698',
  tape: '#d9b983',
  tapeRoll: '#ecdcae',
  ink: '#3a2412',
  /** The electricity, always running. On the wall by the coat. */
  meter: {
    at: [-0.53, 1.22, -1.42],
    size: [0.17, 0.23, 0.07],
    case: '#e9e2d2',
    glass: '#10182c',
    mark: '#e5484d',
  },
  /** Our own models, by gallery name: where they stand and how tall or wide they are. */
  props: {
    hooks: { model: 'kit-hall-coat-hooks', at: [-0.8, 1.39, -1.43], width: 0.48, turn: 0 },
    plant: {
      model: 'kit-living-plant-calathea',
      at: [-0.5, 0.46, -1.18],
      height: 0.42,
      turn: 0.6,
    },
    stand: { model: 'kit-hall-umbrella-stand', at: [1.62, 0, -1.2], height: 0.62, turn: 0.3 },
  },
  /** Somebody's coat, hung by its loop: where from, and how long it is. */
  coat: { at: [-0.84, 1.45, -1.4], length: 0.66, colour: '#b04a30', button: '#e6b04a' },
  /** A lamp already plugged in, out where a wide screen can see it. */
  lamp: { x: -2.75, z: -1.05, height: 1.5, shade: '#ffd27a', pole: '#2a3a6e' },
} as const;

/**
 * The faintest sense of a place behind him on a set: the line where the wall
 * meets the floor, and a doorway of light he has just come through. Fractions
 * of the canvas height, measured from its foot. Nothing else: no furniture,
 * no clutter.
 */
export const STAGE_PLACE = {
  floorLine: 0.3,
  doorHalfWidth: 0.2,
  doorTop: 0.9,
  doorStrength: 0.7,
  softness: 0.012,
} as const;

/**
 * What each raccoon's face does for a moment when he is picked: his one
 * reaction, from the expressions the game already has. Anyone not named
 * winks.
 */
export const STAGE_GREETING: Readonly<Record<string, string>> = {
  boss: 'smug',
  billpayer: 'deadpan',
  freeloader: 'cheeky',
  cryptodegen: 'scheming',
  nightowl: 'yawn',
  gymbro: 'proud',
  rider: 'happy',
  nurse: 'happy',
  influencer: 'starstruck',
  musician: 'love-struck',
  student: 'nervous',
  banker: 'suspicious',
  techbro: 'giggle',
};
/** How long the reaction holds before his face rests, in seconds. */
export const STAGE_GREETING_SECONDS = 1.8;

/**
 * The light rig. Soft and even from the front, as the references are, with
 * one warm rim behind to cut the silhouette out of the backdrop and a weaker
 * kicker on the other side for the tail.
 */
export const STAGE_LIGHTS = {
  ambient: { sky: '#f6f7ff', ground: '#b8ab9c', intensity: 3.1 },
  key: {
    colour: '#fff4e2',
    intensity: 2.3,
    position: [2.1, 3.3, 3.0] as const,
  },
  rim: {
    colour: '#ffcb79',
    intensity: 1.2,
    position: [-2.7, 2.3, -3.2] as const,
  },
  /** The second edge, for the tail side. Cooler and much weaker. */
  kicker: {
    colour: '#9fb4ff',
    intensity: 0.5,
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
    intensity: 0.45,
    /** Overhead, at the horizon and underfoot. */
    top: '#6c6d74',
    horizon: '#2b2d32',
    bottom: '#15161a',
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
  /**
   * The chain.
   *
   * Hue alone will not find it: brown fur is dark orange and sits in the
   * same band, and the Freeloader's T-shirt is yellow cloth that must stay
   * cloth. What separates gold is that it is bright and saturated at once,
   * and only The Boss wears any — so the rule is also per character.
   */
  gold: {
    hueMin: 0.085,
    hueMax: 0.165,
    saturationMin: 0.55,
    valueMin: 0.62,
    roughness: 0.25,
    metalness: 0.9,
  },
  /**
   * Sunglasses. The rule has to be strict and it has to be per character:
   * the Bill-Payer's dark trousers, shoes and tail stripes are the same
   * near-black, and a glossy pair of work trousers is exactly the shiny
   * plastic look we are trying to beat.
   */
  lens: {
    valueMax: 0.06,
    saturationMax: 0.15,
    roughness: 0.12,
    metalness: 0.3,
  },
  /** How hard the sort edges are, so nothing beads along a texture seam. */
  softness: 0.05,
  /** Who is wearing metal. Everyone else's bright yellow is cloth. */
  wearsGold: { boss: true, billpayer: false, freeloader: false } as Record<string, boolean>,
  /** Who is wearing glass. Everyone else's black is cloth and leather. */
  wearsShades: { boss: true, billpayer: false, freeloader: false } as Record<string, boolean>,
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
/**
 * Which way each generated raccoon faces in his own file.
 *
 * Nothing in the pipeline agreed on this and the model contract says
 * nothing about it, so on the character test one stood facing the camera,
 * one stood side on and one showed the founder his back. Radians, added to
 * whatever angle the screen asks for.
 */
export const STAGE_FACING: Record<string, number> = {
  /*
   * A shade off square, so the shoulders read as a three-quarter rather
   * than a passport photograph. It was 0.4 — far enough round that the
   * showcase was showing the founder a cheek. Then 0.14; square since
   * 9 December, when the founder asked for him to face front, eyes on the
   * player — the shoulders' attitude is in his pose, not in a turn.
   */
  boss: 0,
  billpayer: 0,
  freeloader: 0,
};

/**
 * How much of the life layer's look round a raccoon's body can take, 0 to 1.
 *
 * The look turns the neck and the head. On most rigs that is a head; the
 * chain-free Boss of 9 December is one shaggy ball with no neck, his chest
 * fur skinned to it, so a look turned his whole body to profile and back —
 * the cast lineup caught him seventy degrees off the camera. He keeps a
 * fifth of it: enough to glance, not enough to turn away.
 */
export const LOOK_SCALE: Record<string, number> = {
  boss: 0.2,
};

/**
 * Raccoons whose neck and head the stabiliser holds as well as the spine.
 *
 * The generated idle turns the neck a fifth of a turn now and then. On a
 * raccoon with a neck that is a glance; on the Boss, whose chest fur is
 * skinned to his neck, it swung his whole front to profile. Holding the
 * neck to the rest pose like the spine keeps him square to the camera.
 */
export const STEADY_NECK: Record<string, boolean> = {
  boss: true,
};

export const STAGE_SHOW = {
  /**
   * The product shot's lens, as fractions of the raccoon rather than as
   * metres.
   *
   * The studio camera used to be three hard numbers — a position, a target
   * and a field of view — worked out when a raccoon was 1.1 m tall. He is
   * `CAMERA_READABILITY.characterHeight` tall now, which is 1.6, and nobody
   * moved the camera: the frame held 1.58 m of world, so every raccoon on
   * every stage in the game stood taller than the picture and was cut off
   * at the knees and the ears. The founder photographed it twice on
   * 2026-12-09. The stage now works the lens out from the contract, so a
   * raccoon who grows again cannot outgrow his own showcase.
   *
   * `fill` is how much of the canvas height he takes, `eyeLine` is where
   * the camera looks as a fraction of his height, and `lift` is how far
   * above that line the camera itself sits. `minAspect` is the narrowest
   * frame, width over height, that still holds him with his arms out: a
   * canvas narrower than that pulls the camera back until it does, because
   * the field of view is vertical and a tall thin panel otherwise crops his
   * shoulders and an ear (the creator's hero on a desktop, 9 December).
   */
  lens: { fov: 32, fill: 0.74, eyeLine: 0.5, lift: 0.06, minAspect: 0.78 },
  /** Canvases shorter than this are picker cards: they get no sweep. */
  sweepMinHeight: 280,
  /** The settle on entry, in milliseconds, and how far he rises into it. */
  entryMs: 620,
  /**
   * The arrival: he drops the last `drop` metres onto the stage, lands at
   * `land` of the way through `ms`, and his weight settles (`squash` of his
   * height, given back to his width) over the rest.
   */
  entry: { ms: 760, drop: 0.2, land: 0.58, squash: 0.07 },
  /** The turntable: how far it swings either side, in radians, and how slowly. */
  turntableRadians: 0.16,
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
  /**
   * Runs the flat, pays for none of it: chest open, shoulders back.
   *
   * The lean used to be three times this and the head was thrown back with
   * it. Two things went wrong on every stage he stood on. His face pointed
   * at the ceiling, so the showcase showed the underside of a jaw — the
   * founder circled exactly that on 2026-12-09, "why is the character
   * showcase showing like its head is not showing, supposed to face front".
   * And a raccoon leaning that far back *measures* shorter, so the stage's
   * normalisation scaled him up to compensate and cropped his legs out of
   * frame. The attitude now lives in the shoulders and the arms, where it
   * costs neither his face nor his feet.
   */
  boss: [
    { bone: 'mixamorig:Hips', x: 0.02 },
    { bone: 'mixamorig:Spine', x: -0.03 },
    { bone: 'mixamorig:Spine1', x: -0.02 },
    /*
     * No neck or head bend. The first Boss file had his head thrown forty
     * degrees back, and 0.28 on the neck with 0.5 and 0.16 on the head
     * brought it level. The chain-free remake of 9 December stands with his
     * chin level already, so that correction bowed his head and turned his
     * face to profile; it is gone with the model it was for.
     */
    { bone: 'mixamorig:LeftShoulder', z: -0.1 },
    { bone: 'mixamorig:RightShoulder', z: 0.1 },
    { bone: 'mixamorig:LeftArm', z: -0.12 },
    { bone: 'mixamorig:RightArm', z: 0.12 },
  ],
  /** Carries the flat: braced, arms in, shoulders up, chin level. */
  billpayer: [
    { bone: 'mixamorig:Spine', x: 0.06 },
    { bone: 'mixamorig:Spine1', x: 0.05 },
    { bone: 'mixamorig:Neck', x: 0.04 },
    { bone: 'mixamorig:Head', x: 0 },
    { bone: 'mixamorig:LeftShoulder', z: 0.16 },
    { bone: 'mixamorig:RightShoulder', z: -0.16 },
    { bone: 'mixamorig:LeftArm', z: 0.3 },
    { bone: 'mixamorig:RightArm', z: -0.3 },
    { bone: 'mixamorig:LeftForeArm', y: -0.35 },
    { bone: 'mixamorig:RightForeArm', y: 0.35 },
  ],
  /**
   * Does nothing, ever: weight on one hip, arms hanging.
   *
   * Half the slouch it had. A lean is character; a lean this far folded him
   * over his own belly and read, in the founder's word on 2026-12-09, as
   * gibberish. He still stands off one hip — he is just standing.
   */
  freeloader: [
    { bone: 'mixamorig:Hips', z: 0.07, x: -0.04 },
    { bone: 'mixamorig:Spine', x: 0.06, z: -0.05 },
    { bone: 'mixamorig:Spine1', x: 0.04, z: -0.03 },
    { bone: 'mixamorig:Neck', x: 0.02, z: 0.05 },
    { bone: 'mixamorig:Head', x: -0.02, z: 0.06 },
    { bone: 'mixamorig:LeftArm', z: -0.08, x: 0.12 },
    { bone: 'mixamorig:RightArm', z: 0.08, x: 0.12 },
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
  /**
   * How much of the generated clip's body turn to keep.
   *
   * The Meshy "relaxed idle" turns the hips and twists the spine far enough
   * that, at some point in its four seconds, the raccoon has his back to
   * the camera — on the title and the character test, where he is the one
   * thing on screen, that is the whole shot gone. The turn about the
   * vertical axis is scaled down to this fraction on the hips and the spine
   * every frame. Everything else in the clip is untouched, so he still
   * leans, breathes, looks about and swings his arms.
   *
   * Lowered from 0.12 to 0.03 on 5 December 2026. Twelve per cent of a
   * clip that swings about 350 degrees is still roughly forty degrees of
   * turn the shot never asked for, and it moves: a measured walk of the
   * character test caught the raccoon showing the camera the back of his
   * head on the angle the screen opens with, and showing his face on a
   * different one a moment later. The angle buttons were not wrong; the
   * body was drifting underneath them. Three per cent keeps the life in
   * the hips without letting the face leave. The clip is still wrong at
   * source and should be fixed there.
   */
  bodyTurn: 0.03,
  /** The chest rises and falls. */
  breathHeight: 0.011,
  breathSeconds: 4.4,
  /** The weight moves from one foot to the other, out of step with the breath. */
  shiftRoll: 0.021,
  shiftSeconds: 7.3,
  /** And the whole body drifts a little sideways with it. */
  shiftX: 0.013,
} as const;

/**
 * The character light (CH-23): a soft key and a rim that only the raccoons
 * get, in their own material, so a hero reads in any set — backlit on a
 * doorstep at dusk, in a dim hall, against a bright window. Film and games
 * light their heroes this way; no scene light is added and nothing else in
 * the frame changes.
 *
 * Directions are in the camera's frame: the key comes from up and to the
 * left of the lens, the rim wraps the silhouette from behind.
 */
export const CHARACTER_LIGHT = {
  key: {
    /** Degrees off the lens, to the left, and above it. */
    azimuthDeg: 30,
    elevationDeg: 28,
    /** How far round the form the light wraps, 0 a hard terminator. */
    wrap: 0.5,
    /** Added light, as a share of the surface's own colour. */
    intensity: 0.1,
    colour: [1, 0.96, 0.9] as const,
  },
  rim: {
    /** Fresnel exponent: higher is a thinner edge. */
    power: 3,
    intensity: 0.14,
    colour: [1, 0.95, 0.88] as const,
    /** Mostly on the lit side of the edge, a little all round. */
    keySide: 0.65,
  },
  /**
   * The grade (22 December). Under plain white light the cast's baked fur
   * measures about 0.2 less saturated than the approved sheets, and no light
   * can put that back: light only multiplies what the texture holds. So the
   * material lifts saturation where there is little of it and leaves cloth
   * that is already saturated alone: gain times (1 - saturation), fading out below `greyBelow`.
   * `exposure` is the same idea for a bake that is too light or too dark.
   * Measured with `tools/design/cast-light.py`.
   */
  grade: {
    saturationGain: 1.3,
    /**
     * A raccoon whose own map was brought to his sheet wants no lift: on a
     * right map it goes past the sheet and turns brown fur orange.
     */
    saturationGainOf: { boss: 0 } as Record<string, number>,
    /** Under this saturation the lift fades out, so grey fur stays grey. */
    greyBelow: 0.3,
    /**
     * A raccoon whose bake is lighter or darker than his sheet under the
     * same white light. The Boss is not here: his own map was brought to his
     * sheet instead (`tools/characters/regrade-to-sheet.ts`).
     */
    exposure: { billpayer: 1.25 } as Record<string, number>,
  },
} as const;
