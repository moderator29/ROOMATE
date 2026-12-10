/**
 * How the street's people move, as tuning.
 *
 * The founder's note of 9 December: *"I want the street to be filled with
 * raccoons dogs Townsend people etc that have moving and like real human not
 * static that stiff"*. Measured at one in the afternoon over the whole
 * district before any of this existed: of 259 people walking, **227 walked
 * their entire route at one unchanging speed**, a quarter of all walking
 * samples fell between 1.14 and 1.33 metres a second, and three of the
 * district's twelve pavements were never walked on at all. That is the
 * stiffness, in numbers.
 *
 * None of this is engine. It is what a walk looks like — that somebody
 * changes pace over it, that somebody stops at a corner and looks in a
 * window, that two people who stop in the same place end up facing each
 * other, that not everybody crosses the road at the same metre. The rules
 * that read these numbers live in `packages/sim/src/ai/crowd` and hold none
 * of their own (`CLAUDE.md` §8).
 *
 * Every duration here is a **sim minute** and every distance a metre.
 */

/**
 * Why somebody who is walking somewhere is standing still.
 *
 * The point of naming them is `docs/FEEL.md`: stillness with a reason reads
 * as alive and stillness without one reads as broken. A paused walker is
 * drawn standing, and what they are facing comes from which of these it is —
 * somebody at a window is turned to the window, somebody at a kerb is
 * looking the way they mean to go.
 */
export type PauseReason =
  /** Stopped at a frontage, looking in. Turned off the walking line. */
  | 'window'
  /** Waiting at the kerb before crossing. Facing the way they are going. */
  | 'crossing'
  /** Reading something, checking a pocket. Head down, where they stand. */
  | 'checking'
  /** Got where they were going early, and is waiting about. */
  | 'waiting';

export const PAUSE_REASONS: readonly PauseReason[] = ['window', 'crossing', 'checking', 'waiting'];

export const CROWD_MOTION = {
  /**
   * How a walk is cut into legs of its own, so that a person's pace
   * changes over a route instead of holding one number from door to door.
   *
   * Three is the fewest that reads as a change rather than as a single
   * ramp: brisk, easing, brisk again. The swing is a share of the leg's
   * own time, applied as a sine over the legs with a phase of this
   * person's own, so two people on the same pavement are never slowing
   * down together.
   */
  tempo: {
    legs: 3,
    swing: 0.34,
  },
  /**
   * How many times somebody stops on one leg of their day, by weight.
   *
   * Index is the number of stops, and nobody stops three times on one
   * errand. Most legs plan one, and about half of those are then cancelled
   * by the time budget — somebody who has to be somewhere does not stop —
   * so what reaches the pavement is roughly two people in five.
   */
  pauseCountWeights: [40, 38, 22],
  /**
   * How long one stop lasts, in sim minutes, and what it is for.
   *
   * The weights are what people on a pavement are actually doing when they
   * are not walking. The range is three to fourteen sim minutes, which at
   * `CLOCK.secondsPerSimHour` is between four and twenty seconds of
   * somebody's actual attention: long enough to read as a person looking at
   * something, short enough that nobody is furniture. Measured at the first
   * attempt with a range of 1.4 to 6.5: one person in sixty on the pavement
   * was standing, which is not a street.
   */
  pause: {
    minMinutes: 3,
    maxMinutes: 14,
    weights: { window: 34, crossing: 30, checking: 22, waiting: 14 },
    /**
     * How far a stopped person turns off their walking line, in radians,
     * when what they stopped for is beside them rather than ahead.
     *
     * Three quarters of a right angle: enough to read as looking at a
     * frontage, not so much that they have their back to the street.
     */
    turnRadians: 1.25,
  },
  /**
   * The share of a leg's window that may be spent standing still.
   *
   * A stop has to be paid for out of the same window, so the walking that
   * is left is brisker — which is exactly what somebody who stopped to look
   * at something then does. Capped, because a person who stands for most of
   * their window and then sprints is not a person.
   */
  maxPauseShare: 0.34,
  /**
   * The fastest anybody walks, metres a second, after a stop has been paid
   * for. A stop is shortened until the walking that is left fits under
   * this; past it the catch-up reads as a run, and nobody on this street is
   * running.
   */
  maxPaceMetresPerSecond: 1.65,
  /**
   * Somebody who gets there early, and waits.
   *
   * `chance` of it happening on any one leg, and the share of the window
   * they arrive ahead of. It is the other half of a pace spread: a stop
   * makes somebody dawdle and this makes somebody brisk, and the one that
   * is missing is why every measured walk came out at the same metre a
   * second. They stand at the door they were walking to, which is also
   * where a person waiting for somebody stands.
   */
  early: {
    chance: 0.26,
    maxShare: 0.3,
  },
  /**
   * Changing your mind: a few paces back the way you came, then on again.
   *
   * Rare on purpose. It is the one thing on this list that looks like a
   * bug when it is common and like a person when it is not, so it is one
   * leg in forty and never on a walk too short to show it.
   */
  turnBack: {
    chance: 0.025,
    metres: 4.5,
    /** Not worth doing on a walk shorter than this. */
    minRouteMetres: 26,
  },
  /**
   * How much of the time between two stops a walk may take.
   *
   * A walk used to be squeezed into seven tenths of the gap however long
   * the route was, which is where the worst fault on this street came from:
   * a third of the district's five thousand legs demanded a pace over
   * 1.65 metres a second, a tenth demanded over three, and the worst
   * demanded **13.7**. The position was time-driven and the reported speed
   * was clamped to a walk, so those people slid along the paving at a
   * sprint with their feet playing a stroll. Feet that do not match the
   * ground they cover is the plainest kind of not-real there is.
   *
   * So a walk takes the time it needs, up to all of the gap but a stay at
   * the far end: you have to be somewhere once you get there, and a stop
   * nobody is ever standing at is not a stop. The stay is a few minutes, or
   * a share of a short gap — on a gap of four hours it costs the walk
   * nothing, and on a gap of ten minutes it never takes more than it used
   * to.
   */
  walkWindow: {
    stayMinutes: 6,
  },
  /**
   * Time in hand, and who has any.
   *
   * A walk used to be given exactly the minutes it takes at the walker's
   * own pace, which sounds right and is the reason nobody could ever stop:
   * a route with no slack in it cannot afford a glance in a window, so the
   * stops this file describes were planned and then cancelled, every one of
   * them, by the budget. Measured: the median leg demanded 1.30 metres a
   * second of a person who walks at 1.30.
   *
   * So some legs are set off on early and some are not, and the difference
   * is most of what a street looks like. Somebody with time in hand dawdles
   * and stops and looks about; somebody without it walks straight there at
   * their own pace and does not stop once — and both of those are people.
   */
  slack: {
    chance: 0.85,
    maxShare: 0.55,
  },
  /**
   * How near two people can ever actually be, centre to centre.
   *
   * `CROWD.spacing.minGapMetres` is the room people like to leave, and it is
   * opened gently — no faster than a slow walk — so a newcomer does not
   * shove a neighbour half a metre in one frame. Measured over the district
   * at one in the afternoon, that gentleness turned out to be a hole:
   * easing at nine tenths of a metre a second is a centimetre and a half a
   * frame, and two people walking towards each other close four times
   * faster than that, so **the closest pair on the street was zero metres
   * apart** and a tenth of all close pairs were inside thirty centimetres.
   * They walked straight through each other.
   *
   * So there are two distances. The gap above is a preference, eased.
   * This one is a body, and it is not negotiable: it is applied last, at
   * once, however fast anybody is walking. Half a metre is two shoulders.
   */
  bodyMetres: 0.52,
  /**
   * How much of the route everybody shares.
   *
   * A walk from one block to another leaves its pavement at the point
   * nearest where it is going, which was one point for every person making
   * that journey: two of the district's twelve pavements carried 59 per
   * cent of all walking and three carried nobody. `crossingChoices` is how
   * many of the nearest points count as a crossing, and a person takes one
   * of them, so the same journey is walked along different lengths of the
   * same pavement.
   */
  routing: {
    crossingChoices: 4,
    /**
     * How often somebody goes the long way round a block, and the most
     * extra walking that is allowed to cost.
     *
     * People do not all walk the same side of a block. Bounded, because a
     * detour the long way round a big block is not a scenic route, it is a
     * person who has lost their mind.
     */
    longWayChance: 0.3,
    longWayMaxExtraMetres: 34,
  },
} as const;
