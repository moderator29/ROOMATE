/**
 * What the desks, gates and instructors say. Twelve words or fewer a line.
 * Humour never touches money: every amount on screen is the exact figure,
 * written by `formatCoinsFull`, never inside a joke.
 */

import type { ActivityGrade, ActivityRefusalId, SkillId } from './types.js';

export const ACTIVITY_COPY = {
  refusal: {
    'unknown-activity': 'Nobody here has heard of that one.',
    closed: 'Closed right now. The hours are on the door.',
    'already-in': 'You are already booked in. One thing at a time.',
    full: 'That slot is full. Try the next one.',
    short: 'Not enough coins in the jar for this one.',
    'too-tired': 'Too tired for this. Sleep first, then come back.',
    weather: 'Not in this weather. Something indoors, maybe?',
    'needs-skill': 'Do a tandem first. Then the sky is yours.',
    unpaid: 'Pay at the desk first.',
    'not-finished': 'Not done yet. Finish what you started.',
    'nothing-owed': 'Nothing to collect here.',
    airborne: 'You are in a plane. The only way out is down.',
  } as Readonly<Record<ActivityRefusalId, string>>,
  /** Said once the wallet has taken the money and the session is yours. */
  booked: "You're in.",
  /** Said for a free activity, where nothing was paid. */
  started: 'Off you go.',
  /** Said on walking out before the end. */
  leftEarly: 'Left early. The good bit was at the end.',
  /** Said when a refund has landed in the purse. */
  refunded: 'Money back in the jar.',
  grade: {
    rough: 'Rough one. Everybody has them.',
    decent: 'Decent. Solid. Respectable.',
    great: 'Great session. Somebody noticed.',
  } as Readonly<Record<ActivityGrade, string>>,
  /** Said when a prize has been credited. The amount is shown beside it, exact. */
  prize: 'A house prize, paid into the jar.',
  skill: {
    fitness: 'Fitness',
    ball: 'Ball games',
    bowling: 'Bowling',
    reflex: 'Reflexes',
    sky: 'Sky',
  } as Readonly<Record<SkillId, string>>,
  /** The jump's own lines, by moment. */
  jump: {
    door: 'Green light. Feet to the edge.',
    pull: 'Pull now. Or the box will.',
    flare: 'Flare! Now!',
    soft: 'Soft landing. The ground approves.',
    roll: 'A roll on the grass. Graceful, almost.',
  },
} as const;
