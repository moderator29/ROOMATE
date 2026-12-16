/**
 * Faces that game events put on the raccoons (16 December, follow-up 16:
 * "a face is always doing something").
 *
 * Each event gives a short run of beats to the raccoon it happened to (`doer`)
 * and to anybody who saw it (`witness`). A beat is an expression held for so
 * many seconds; the face eases into each in turn (`FACE_FEEL.blendSeconds`,
 * with the take's overshoot on the big ones), and when the run is over his
 * own face, read off needs and mood, comes back. `reactionFace` in
 * `packages/sim` plays them.
 */

import type { Expression } from './expressions.js';

export const FACE_EVENTS = [
  'chore-done',
  'rent-due',
  'prank-landed',
  'meal',
  'mess',
  'friend-arrives',
  'door-knock',
] as const;

export type FaceEvent = (typeof FACE_EVENTS)[number];

export type FaceRole = 'doer' | 'witness';

export interface FaceBeat {
  readonly expression: Expression;
  readonly seconds: number;
}

export const FACE_REACTIONS: Readonly<
  Record<FaceEvent, Readonly<Record<FaceRole, readonly FaceBeat[]>>>
> = {
  /* He finished the dishes and wants everyone to know. */
  'chore-done': {
    doer: [
      { expression: 'proud', seconds: 1.8 },
      { expression: 'smug', seconds: 1.2 },
    ],
    witness: [{ expression: 'happy', seconds: 1.4 }],
  },
  /* The landlord's knock about the rent: a gulp, then the sweat. */
  'rent-due': {
    doer: [
      { expression: 'gasp', seconds: 0.6 },
      { expression: 'nervous', seconds: 2.4 },
    ],
    witness: [
      { expression: 'eye-roll', seconds: 1.2 },
      { expression: 'nervous', seconds: 1.2 },
    ],
  },
  /* The doer is the victim; the witness, often the prankster, enjoys it. */
  'prank-landed': {
    doer: [
      { expression: 'gasp', seconds: 0.8 },
      { expression: 'angry', seconds: 1.6 },
    ],
    witness: [
      { expression: 'scheming', seconds: 0.5 },
      { expression: 'laughing', seconds: 1.2 },
      { expression: 'crying-laughing', seconds: 1.2 },
    ],
  },
  /* Food: the first bite melts him; the roommate watching wants some. */
  meal: {
    doer: [
      { expression: 'love-struck', seconds: 1.6 },
      { expression: 'happy', seconds: 1 },
    ],
    witness: [
      { expression: 'hungry', seconds: 1.2 },
      { expression: 'pleading', seconds: 1.2 },
    ],
  },
  /* Somebody left a mess: the maker looks innocent, the finder smells it. */
  mess: {
    doer: [
      { expression: 'cheeky', seconds: 1 },
      { expression: 'guilty', seconds: 1.2 },
    ],
    witness: [
      { expression: 'disgusted', seconds: 1.6 },
      { expression: 'suspicious', seconds: 1.4 },
    ],
  },
  /* A friend at the door: the arriving raccoon beams, the flat lights up. */
  'friend-arrives': {
    doer: [{ expression: 'happy', seconds: 1.6 }],
    witness: [
      { expression: 'starstruck', seconds: 1 },
      { expression: 'happy', seconds: 1.4 },
    ],
  },
  /* A knock nobody expected: who is that, and is it about the rent. */
  'door-knock': {
    doer: [{ expression: 'suspicious', seconds: 1.4 }],
    witness: [
      { expression: 'surprised', seconds: 0.5 },
      { expression: 'suspicious', seconds: 1.2 },
    ],
  },
};

/** How far away, in metres, a raccoon still sees an event and reacts as a witness. */
export const FACE_WITNESS_METRES = 7;
