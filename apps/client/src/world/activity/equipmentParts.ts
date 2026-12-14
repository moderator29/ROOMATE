/**
 * The sports centre's equipment as part lists, one per anchor kind, in the
 * anchor's own frame: the use spot at the origin, the raccoon facing +Z.
 *
 * Stand-in kit, sized for a 1.1 m raccoon, until Lane 27's place brings its
 * own. Each part names a finish, and `EquipmentSet` merges every part of a
 * finish across the whole hall into one buffer: the hall's kit is one draw
 * call per finish, however many treadmills stand in it.
 */

export type Finish =
  | 'frame'
  | 'chrome'
  | 'rubber'
  | 'upholstery'
  | 'accent'
  | 'screen'
  | 'plastic'
  | 'foam'
  | 'timber'
  | 'locker';

export interface Part {
  readonly shape: 'box' | 'cyl';
  /** Box: width, height, depth. Cylinder: radius, height, radius (bottom). */
  readonly size: readonly [number, number, number];
  readonly at: readonly [number, number, number];
  /** Euler radians. A cylinder stands along Y before this. */
  readonly rot?: readonly [number, number, number];
  readonly finish: Finish;
}

const box = (
  size: readonly [number, number, number],
  at: readonly [number, number, number],
  finish: Finish,
  rot?: readonly [number, number, number],
): Part =>
  rot === undefined ? { shape: 'box', size, at, finish } : { shape: 'box', size, at, finish, rot };

const cyl = (
  radius: number,
  height: number,
  at: readonly [number, number, number],
  finish: Finish,
  rot?: readonly [number, number, number],
): Part =>
  rot === undefined
    ? { shape: 'cyl', size: [radius, height, radius], at, finish }
    : { shape: 'cyl', size: [radius, height, radius], at, finish, rot };

const SIDEWAYS: readonly [number, number, number] = [0, 0, Math.PI / 2];

const treadmill: readonly Part[] = [
  box([0.82, 0.12, 1.95], [0, 0.06, 0.05], 'frame'),
  box([0.62, 0.03, 1.7], [0, 0.135, 0.05], 'rubber'),
  box([0.1, 0.06, 1.8], [-0.36, 0.15, 0.05], 'plastic'),
  box([0.1, 0.06, 1.8], [0.36, 0.15, 0.05], 'plastic'),
  box([0.7, 0.08, 0.12], [0, 0.1, 0.98], 'accent'),
  cyl(0.032, 1.05, [-0.33, 0.66, 0.86], 'frame', [0.18, 0, 0]),
  cyl(0.032, 1.05, [0.33, 0.66, 0.86], 'frame', [0.18, 0, 0]),
  box([0.74, 0.3, 0.12], [0, 1.18, 0.93], 'plastic', [-0.5, 0, 0]),
  box([0.44, 0.2, 0.02], [0, 1.19, 0.86], 'screen', [-0.5, 0, 0]),
  cyl(0.024, 0.55, [-0.35, 0.98, 0.58], 'chrome', [Math.PI / 2, 0, 0]),
  cyl(0.024, 0.55, [0.35, 0.98, 0.58], 'chrome', [Math.PI / 2, 0, 0]),
];

const exerciseBike: readonly Part[] = [
  box([0.46, 0.06, 1.05], [0, 0.03, 0.18], 'frame'),
  box([0.56, 0.05, 0.1], [0, 0.03, -0.3], 'rubber'),
  box([0.56, 0.05, 0.1], [0, 0.03, 0.66], 'rubber'),
  cyl(0.036, 0.58, [0, 0.3, -0.02], 'frame', [-0.15, 0, 0]),
  box([0.24, 0.07, 0.3], [0, 0.6, 0], 'upholstery'),
  cyl(0.27, 0.07, [0, 0.33, 0.46], 'chrome', SIDEWAYS),
  cyl(0.29, 0.05, [0, 0.33, 0.46], 'accent', SIDEWAYS),
  cyl(0.038, 0.86, [0, 0.5, 0.56], 'frame', [-0.22, 0, 0]),
  box([0.48, 0.04, 0.05], [0, 0.9, 0.66], 'rubber'),
  box([0.2, 0.14, 0.06], [0, 0.96, 0.72], 'plastic', [-0.4, 0, 0]),
  box([0.14, 0.09, 0.01], [0, 0.965, 0.69], 'screen', [-0.4, 0, 0]),
  box([0.1, 0.025, 0.07], [-0.13, 0.3, 0.28], 'rubber'),
  box([0.1, 0.025, 0.07], [0.13, 0.36, 0.22], 'rubber'),
];

/** The head of the lifter at the origin, the feet towards +Z. */
const weightBench: readonly Part[] = [
  box([0.36, 0.3, 0.07], [0, 0.15, -0.02], 'frame'),
  box([0.36, 0.3, 0.07], [0, 0.15, 1.08], 'frame'),
  box([0.06, 0.06, 1.12], [0, 0.27, 0.53], 'frame'),
  box([0.34, 0.08, 1.28], [0, 0.32, 0.52], 'upholstery'),
  cyl(0.032, 1.06, [-0.46, 0.53, -0.16], 'frame'),
  cyl(0.032, 1.06, [0.46, 0.53, -0.16], 'frame'),
  box([1.0, 0.05, 0.05], [0, 0.04, -0.16], 'frame'),
  box([0.06, 0.04, 0.1], [-0.46, 0.8, -0.1], 'chrome'),
  box([0.06, 0.04, 0.1], [0.46, 0.8, -0.1], 'chrome'),
  cyl(0.018, 1.7, [0, 0.84, -0.08], 'chrome', SIDEWAYS),
  cyl(0.2, 0.05, [-0.64, 0.84, -0.08], 'rubber', SIDEWAYS),
  cyl(0.2, 0.05, [0.64, 0.84, -0.08], 'rubber', SIDEWAYS),
  cyl(0.15, 0.04, [-0.69, 0.84, -0.08], 'accent', SIDEWAYS),
  cyl(0.15, 0.04, [0.69, 0.84, -0.08], 'accent', SIDEWAYS),
];

/** The lifter stands at the origin facing the bar's hooks; uprights round him. */
const squatRack: readonly Part[] = [
  box([1.7, 0.04, 1.7], [0, 0.02, 0], 'timber'),
  box([0.55, 0.041, 1.7], [-0.6, 0.021, 0], 'rubber'),
  box([0.55, 0.041, 1.7], [0.6, 0.021, 0], 'rubber'),
  ...[-0.62, 0.62].flatMap((x) =>
    [-0.5, 0.5].map((z) => box([0.07, 1.95, 0.07], [x, 0.995, z], 'frame')),
  ),
  box([1.31, 0.07, 0.07], [0, 1.95, -0.5], 'frame'),
  box([1.31, 0.07, 0.07], [0, 1.95, 0.5], 'frame'),
  box([0.07, 0.07, 1.07], [-0.62, 1.95, 0], 'frame'),
  box([0.07, 0.07, 1.07], [0.62, 1.95, 0], 'frame'),
  box([0.06, 0.05, 0.14], [-0.62, 0.86, 0.42], 'chrome'),
  box([0.06, 0.05, 0.14], [0.62, 0.86, 0.42], 'chrome'),
  box([0.07, 0.07, 0.9], [-0.62, 0.42, 0.0], 'accent'),
  box([0.07, 0.07, 0.9], [0.62, 0.42, 0.0], 'accent'),
  cyl(0.018, 1.75, [0, 0.9, 0.4], 'chrome', SIDEWAYS),
  cyl(0.22, 0.06, [-0.78, 0.9, 0.4], 'rubber', SIDEWAYS),
  cyl(0.22, 0.06, [0.78, 0.9, 0.4], 'rubber', SIDEWAYS),
  cyl(0.17, 0.05, [-0.84, 0.9, 0.4], 'rubber', SIDEWAYS),
  cyl(0.17, 0.05, [0.84, 0.9, 0.4], 'rubber', SIDEWAYS),
];

/** Seated at the origin, facing the stack at +Z. */
const cableMachine: readonly Part[] = [
  box([0.36, 0.08, 0.36], [0, 0.34, 0], 'upholstery'),
  box([0.1, 0.3, 0.1], [0, 0.15, 0], 'frame'),
  box([0.12, 0.06, 1.3], [0, 0.03, 0.55], 'frame'),
  box([0.44, 0.24, 0.05], [0, 0.14, 0.55], 'frame', [-0.5, 0, 0]),
  box([0.6, 2.0, 0.34], [0, 1.0, 1.2], 'frame'),
  box([0.34, 0.95, 0.12], [0, 0.6, 1.0], 'rubber'),
  box([0.3, 0.06, 0.13], [0, 1.1, 1.0], 'chrome'),
  box([0.04, 0.04, 0.62], [0, 0.48, 0.66], 'rubber'),
  box([0.32, 0.035, 0.035], [0, 0.48, 0.34], 'chrome'),
  cyl(0.06, 0.05, [0, 0.5, 0.98], 'accent', SIDEWAYS),
  box([0.62, 0.12, 0.36], [0, 1.96, 1.2], 'accent'),
];

const gymMat: readonly Part[] = [
  box([0.66, 0.02, 1.5], [0, 0.01, 0.35], 'foam'),
  cyl(0.07, 0.42, [0.46, 0.07, 0.6], 'accent', [0, 0, Math.PI / 2]),
];

/** Standing at the origin, facing the lockers at +Z. */
const lockerBank: readonly Part[] = [
  box([1.3, 1.85, 0.46], [0, 0.95, 0.6], 'locker'),
  box([1.32, 0.05, 0.48], [0, 0.03, 0.6], 'frame'),
  ...[-0.43, 0, 0.43].map((x) => box([0.012, 1.78, 0.01], [x + 0.215, 0.95, 0.365], 'frame')),
  ...[-0.43, 0, 0.43].flatMap((x) => [
    box([0.06, 0.03, 0.02], [x, 1.25, 0.36], 'chrome'),
    box([0.06, 0.03, 0.02], [x, 0.55, 0.36], 'chrome'),
  ]),
  box([1.2, 0.06, 0.32], [0, 0.4, -0.36], 'timber'),
  box([0.05, 0.38, 0.26], [-0.5, 0.19, -0.36], 'frame'),
  box([0.05, 0.38, 0.26], [0.5, 0.19, -0.36], 'frame'),
];

const changingCubicle: readonly Part[] = [
  box([0.05, 1.9, 1.2], [-0.6, 1.0, 0.55], 'plastic'),
  box([0.05, 1.9, 1.2], [0.6, 1.0, 0.55], 'plastic'),
  box([1.25, 1.9, 0.05], [0, 1.0, 1.15], 'plastic'),
  box([0.9, 0.05, 0.3], [0, 0.45, 0.98], 'timber'),
  box([0.06, 0.06, 0.06], [0.3, 1.5, 1.1], 'chrome'),
  box([0.04, 1.6, 0.04], [-0.56, 1.0, -0.04], 'accent'),
];

const shower: readonly Part[] = [
  box([1.0, 2.2, 0.06], [0, 1.1, 0.5], 'plastic'),
  cyl(0.02, 1.5, [0, 0.95, 0.44], 'chrome'),
  box([0.16, 0.03, 0.16], [0, 1.68, 0.36], 'chrome'),
  box([0.1, 0.06, 0.05], [0.18, 1.0, 0.45], 'chrome'),
  box([0.7, 0.02, 0.7], [0, 0.01, 0.15], 'rubber'),
];

/** Standing at the top of the steps, the water ahead at +Z. */
const poolSteps: readonly Part[] = [
  cyl(0.025, 1.0, [-0.4, 0.5, 0.1], 'chrome'),
  cyl(0.025, 1.0, [0.4, 0.5, 0.1], 'chrome'),
  cyl(0.025, 0.7, [-0.4, 1.0, 0.45], 'chrome', [Math.PI / 2, 0, 0]),
  cyl(0.025, 0.7, [0.4, 1.0, 0.45], 'chrome', [Math.PI / 2, 0, 0]),
  cyl(0.025, 1.2, [-0.4, 0.4, 0.8], 'chrome'),
  cyl(0.025, 1.2, [0.4, 0.4, 0.8], 'chrome'),
];

/** Standing at the ladder, the water ahead at +Z: rails rise from the water over the edge. */
const poolLadder: readonly Part[] = [
  cyl(0.025, 1.7, [-0.25, 0.05, 0.62], 'chrome'),
  cyl(0.025, 1.7, [0.25, 0.05, 0.62], 'chrome'),
  cyl(0.025, 0.4, [-0.25, 0.9, 0.42], 'chrome', [Math.PI / 2, 0, 0]),
  cyl(0.025, 0.4, [0.25, 0.9, 0.42], 'chrome', [Math.PI / 2, 0, 0]),
  cyl(0.025, 0.9, [-0.25, 0.45, 0.22], 'chrome'),
  cyl(0.025, 0.9, [0.25, 0.45, 0.22], 'chrome'),
  ...[-0.3, -0.6, -0.9].map((y) => box([0.5, 0.03, 0.08], [0, y, 0.66], 'chrome')),
];

/** Staff stand at the origin facing customers at +Z. */
const receptionDesk: readonly Part[] = [
  box([2.6, 0.95, 0.62], [0, 0.48, 0.5], 'timber'),
  box([2.7, 0.05, 0.72], [0, 0.98, 0.5], 'plastic'),
  box([2.6, 0.12, 0.02], [0, 0.82, 0.82], 'accent'),
  box([0.42, 0.28, 0.03], [0.6, 1.18, 0.34], 'screen'),
  box([0.08, 0.16, 0.08], [0.6, 1.04, 0.36], 'frame'),
  box([0.3, 0.02, 0.12], [0.6, 1.01, 0.5], 'frame'),
  box([0.5, 0.7, 0.4], [-0.9, 0.35, -0.6], 'frame'),
  box([0.4, 0.02, 0.34], [-0.4, 1.01, 0.62], 'foam'),
];

/** Seated at 1.5 m facing the pool along +Z. */
const lifeguardChair: readonly Part[] = [
  ...[-0.34, 0.34].flatMap((x) =>
    [-0.3, 0.3].map((z) => cyl(0.035, 1.5, [x, 0.75, z], 'plastic', [z > 0 ? 0.08 : -0.08, 0, 0])),
  ),
  box([0.64, 0.07, 0.52], [0, 1.47, 0], 'plastic'),
  box([0.64, 0.6, 0.06], [0, 1.8, -0.26], 'plastic'),
  ...[0.4, 0.8, 1.1].map((y) => box([0.68, 0.035, 0.05], [0, y, -0.34], 'plastic')),
  box([0.5, 0.4, 0.05], [0, 1.25, 0.3], 'accent'),
  cyl(0.018, 1.4, [0.42, 2.2, -0.2], 'chrome'),
];

const poolsideBench: readonly Part[] = [
  box([1.7, 0.06, 0.42], [0, 0.4, 0], 'timber'),
  box([1.7, 0.42, 0.05], [0, 0.66, -0.2], 'timber', [-0.15, 0, 0]),
  box([0.06, 0.38, 0.38], [-0.75, 0.19, 0], 'frame'),
  box([0.06, 0.38, 0.38], [0.75, 0.19, 0], 'frame'),
];

/** Every kind of anchor with something built at it. */
export const EQUIPMENT: Readonly<Record<string, readonly Part[]>> = {
  treadmill,
  'exercise-bike': exerciseBike,
  'weight-bench': weightBench,
  'squat-rack': squatRack,
  'cable-machine': cableMachine,
  'gym-mat': gymMat,
  locker: lockerBank,
  'changing-cubicle': changingCubicle,
  shower,
  'pool-steps': poolSteps,
  'pool-ladder': poolLadder,
  'reception-desk': receptionDesk,
  'lifeguard-chair': lifeguardChair,
  'poolside-bench': poolsideBench,
};

/**
 * The little things a gym has that nobody uses as a station, in hall
 * coordinates: a dumbbell rack, plate tree, water cooler, towel bin,
 * kickboard rack, wet-floor sign, speakers.
 */
export const HALL_DRESSING: readonly {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly parts: readonly Part[];
}[] = [
  {
    x: -6.4,
    z: -10.9,
    facing: Math.PI,
    parts: [
      box([1.8, 0.05, 0.5], [0, 0.45, 0], 'frame', [0.25, 0, 0]),
      box([1.8, 0.05, 0.5], [0, 0.85, -0.05], 'frame', [0.25, 0, 0]),
      ...[-0.7, -0.35, 0, 0.35, 0.7].flatMap((x, i) => [
        cyl(0.045 + i * 0.006, 0.26, [x, 0.52, 0.02], 'rubber', SIDEWAYS),
        cyl(0.04 + i * 0.005, 0.22, [x, 0.92, -0.03], 'rubber', SIDEWAYS),
      ]),
      box([0.05, 0.9, 0.4], [-0.9, 0.45, 0], 'frame'),
      box([0.05, 0.9, 0.4], [0.9, 0.45, 0], 'frame'),
    ],
  },
  {
    x: -3.6,
    z: 2.6,
    facing: 0,
    parts: [
      cyl(0.03, 1.2, [0, 0.6, 0], 'frame'),
      box([0.5, 0.04, 0.5], [0, 0.02, 0], 'frame'),
      ...[0.3, 0.55, 0.8].map((y, i) =>
        cyl(0.2 - i * 0.03, 0.05, [0, y, 0.08], 'rubber', [Math.PI / 2, 0, 0]),
      ),
      ...[0.4, 0.65].map((y, i) =>
        cyl(0.16 - i * 0.02, 0.05, [0, y, -0.08], 'rubber', [Math.PI / 2, 0, 0]),
      ),
    ],
  },
  {
    x: -1.0,
    z: -6.2,
    facing: -Math.PI / 2,
    parts: [
      box([0.34, 0.9, 0.34], [0, 0.45, 0], 'plastic'),
      cyl(0.13, 0.4, [0, 1.1, 0], 'screen'),
      box([0.1, 0.05, 0.06], [0, 0.85, 0.18], 'chrome'),
    ],
  },
  {
    x: 2.6,
    z: -6.4,
    facing: 0,
    parts: [cyl(0.25, 0.7, [0, 0.35, 0], 'accent'), cyl(0.27, 0.05, [0, 0.71, 0], 'frame')],
  },
  {
    x: 17.4,
    z: -2.2,
    facing: -Math.PI / 2,
    parts: [
      box([1.2, 1.0, 0.3], [0, 0.5, 0], 'frame'),
      ...[-0.4, -0.13, 0.13, 0.4].map((x) =>
        box([0.24, 0.36, 0.05], [x, 0.75, 0.12], 'foam', [-0.2, 0, 0]),
      ),
      ...[-0.4, -0.13, 0.13, 0.4].map((x) =>
        box([0.24, 0.36, 0.05], [x, 0.32, 0.12], 'accent', [-0.2, 0, 0]),
      ),
    ],
  },
  {
    x: 3.6,
    z: 6.6,
    facing: 0.4,
    parts: [
      box([0.34, 0.6, 0.02], [0, 0.3, 0.08], 'accent', [0.18, 0, 0]),
      box([0.34, 0.6, 0.02], [0, 0.3, -0.08], 'accent', [-0.18, 0, 0]),
    ],
  },
  /* Towels folded on the benches and over the treadmill rails, bottles by the consoles. */
  ...[
    [-15.6, 0.9],
    [-12.6, 0.9],
  ].map(([x = 0, z = 0]) => ({
    x,
    z,
    facing: 0,
    parts: [box([0.3, 0.04, 0.22], [0, 0.38, 0], 'plastic')],
  })),
  ...[-16, -14.4, -12.8].map((x) => ({
    x,
    z: 8.4,
    facing: 0,
    parts: [
      box([0.05, 0.3, 0.18], [0.37, 0.88, 0.55], 'plastic', [0, 0, 0.2]),
      cyl(0.035, 0.2, [-0.3, 1.38, 0.88], 'accent'),
    ],
  })),
  /* The free-weights zone: a raised rubber platform round the racks and benches. */
  {
    x: -10.6,
    z: 0.6,
    facing: 0,
    parts: [box([12.4, 0.02, 4.6], [0, 0.01, 0], 'rubber')],
  },
  /* Wall pictograms over the mirror: a dumbbell, a runner's stride, a wave for the pool. */
  {
    x: -9.5,
    z: -11.85,
    facing: 0,
    parts: [
      box([3.2, 1.0, 0.04], [0, 3.4, 0], 'frame'),
      box([1.4, 0.12, 0.02], [0, 3.4, 0.03], 'accent'),
      box([0.16, 0.6, 0.02], [-0.7, 3.4, 0.03], 'accent'),
      box([0.16, 0.6, 0.02], [0.7, 3.4, 0.03], 'accent'),
    ],
  },
  {
    x: 10,
    z: -11.85,
    facing: 0,
    parts: [
      box([3.2, 0.6, 0.04], [0, 4.6, 0], 'frame'),
      ...[-1, -0.33, 0.33, 1].map((x) =>
        box([0.5, 0.1, 0.02], [x, 4.6, 0.03], 'accent', [0, 0, x > 0 ? 0.3 : -0.3]),
      ),
    ],
  },
];
