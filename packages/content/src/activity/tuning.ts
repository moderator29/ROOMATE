/**
 * Every number the activity rules read that is not one activity's own.
 *
 * Grades, skills and the parachute's physics. `packages/sim/src/activity`
 * owns no number; it reads these.
 */

import type { ActivityGrade } from './types.js';

export const ACTIVITY = {
  /**
   * Practice needed for each skill level, from level 0. Five levels above
   * none. A decent session is worth 20 to 40, so level 1 is a couple of
   * visits and level 5 is a habit.
   */
  skillLevels: [0, 40, 120, 260, 480, 800] as readonly number[],
  /**
   * How a session's grade is rolled: a seeded roll from 0 to 1, plus this
   * much per skill level. At or over `great` it went great; under `rough`,
   * rough. A level-5 regular still has bad days, just fewer.
   */
  grade: {
    perLevel: 0.08,
    great: 0.75,
    rough: 0.3,
  },
  /** How the grade scales the finish bonus and the practice gained. */
  gradeFactor: { rough: 0.5, decent: 1, great: 1.5 } as Readonly<Record<ActivityGrade, number>>,
  /** Grades from worst to best, for comparing one with another. */
  gradeOrder: ['rough', 'decent', 'great'] as readonly ActivityGrade[],
  /** The seed the outcomes roll from, before a save has its own. */
  seed: 'the-green',
} as const;

/**
 * The jump, in metres, metres per second and real seconds.
 *
 * Real numbers where they read true, compressed where the real thing is too
 * long for a phone: a real canopy ride from 1,000 m is five minutes, ours
 * sinks faster so it is about a minute and a half, which still feels like
 * hanging over a city. Freefall is real: about thirty seconds at terminal.
 */
export const PARACHUTE = {
  /** Seconds each ground and cabin phase lasts before the next. */
  phaseSeconds: {
    briefing: 12,
    'kit-up': 8,
    board: 6,
    climb: 20,
  },
  /** At the door the instructor counts you out after this long on a tandem. */
  tandemCountSeconds: 4,
  /** Exit height. */
  exitAltitude: 2400,
  /** How far upwind of the target the pilot puts the jumpers out. */
  spotDistance: 300,
  gravity: 9.8,
  /** Freefall settles at this falling speed, belly to earth. */
  terminal: 55,
  /** How fast leaning on the stick moves a body sideways in freefall. */
  trackSpeed: 6,
  /** The instructor pulls here on a tandem. A solo jumper may pull any time below exit. */
  tandemDeployAltitude: 1000,
  /** The automatic opener fires here if nobody pulled. Nobody is ever hurt. */
  autoDeployAltitude: 700,
  /** Seconds from the pull to a canopy that flies. */
  inflateSeconds: 3,
  /** Under canopy: sink, forward speed and how fast the toggles turn it. */
  canopySink: 12,
  canopyForward: 10,
  turnRate: 0.9,
  /** The flare works only in this height band. Earlier and it stalls out; later is the grass. */
  flareWindow: { from: 12, to: 2 },
  /** A flared canopy sinks and flies at these speeds until touchdown. */
  flareSink: 2,
  flareForward: 4,
  /** Touching down faster than this is a roll on the grass. */
  softLanding: 4,
  /** Wind on the day: speed in metres per second, from calm to breezy. */
  wind: { min: 0, max: 4 },
  /** Landing distance from the target that grades the jump, in metres. */
  grade: { great: 8, decent: 40 },
} as const;
