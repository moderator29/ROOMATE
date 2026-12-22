/**
 * Where a paw is on him on purpose. Fur gives, so a paw that rests on his hip
 * is a little way into it: these are not faults, and each says why, as long
 * as it is no deeper than a paw is thick. Anything not named here is a fault.
 */

import type { Buried } from './armsClear.testkit.ts';

interface Meant {
  readonly clips: readonly string[];
  readonly limb: RegExp;
  readonly why: string;
  /** He is not drawn there, so how deep does not matter. */
  readonly unseen?: boolean;
}

/** A paw's own thickness: deeper than this it is in him, not on him. */
const PAW_THICK_M = 0.08;
/** Of a limb, how much has to be inside before it is a fault: the head shows it sooner. */
const HEAD_SHARE = 0.25;
const TRUNK_SHARE = 0.5;
const POINTING_M = 0.02;

const LEFT = /^left (hand|forearm) in torso$/;
const RIGHT = /^right (hand|forearm) in torso$/;
const BOTH = /(hand|forearm) in torso$/;

export const MEANT: readonly Meant[] = [
  {
    clips: [
      'argue-point',
      'pose-nod',
      'pose-wink',
      'wand-scan',
      'press-button',
      'stand-bosslady',
      'stand-rider',
      'stand-caretaker',
      'stand-cook',
      'hands-hips',
      'slip-fall',
    ],
    limb: LEFT,
    why: 'a paw on his hip',
  },
  {
    clips: [
      'hands-hips',
      'slip-fall',
      'stand-boss',
      'stand-cook',
      'stand-influencer',
      'stand-techbro',
    ],
    limb: RIGHT,
    why: 'a paw on his hip',
  },
  {
    clips: ['hide-behind-back', 'stand-landlord', 'stand-banker'],
    limb: BOTH,
    why: 'paws behind his back',
  },
  { clips: ['stand-server'], limb: LEFT, why: 'a paw behind his back' },
  { clips: ['sleep-bed', 'laugh'], limb: LEFT, why: 'a paw on his belly' },
  { clips: ['stand-shopkeeper'], limb: BOTH, why: 'paws on her apron' },
  { clips: ['pose-arms-folded'], limb: BOTH, why: 'arms folded' },
  { clips: ['shiver'], limb: BOTH, why: 'hugging himself' },
  { clips: ['scrub-pot'], limb: LEFT, why: 'the pot held at his belly' },
  { clips: ['facepalm'], limb: /^right hand in head$/, why: 'a paw on his face' },
  { clips: ['fake-call'], limb: /^right hand in head$/, why: 'the phone at his ear' },
  { clips: ['crouch-hide'], limb: /hand in head$/, why: 'paws over his mouth' },
  { clips: ['seated-sip'], limb: /^right hand in head$/, why: 'the can at his lips' },
  {
    clips: ['bed-sleep', 'bed-sleep-right'],
    limb: /forearm in torso$/,
    why: 'the arm under the cover, where he is not drawn',
    unseen: true,
  },
];

/** Whether a limb is there on purpose in this clip, this many metres deep. */
export function isMeant({ clip, what, depth }: Buried): boolean {
  return MEANT.some(
    ({ clips, limb, unseen }) =>
      clips.includes(clip) && limb.test(what) && (unseen === true || depth <= PAW_THICK_M),
  );
}

/** Whether what the sweep found is a limb in him, or only fur touching fur. */
export function isBuried({ what, depth, share }: Buried): boolean {
  if (what.startsWith('pointing')) return depth >= POINTING_M;
  return share >= (what.endsWith('head') ? HEAD_SHARE : TRUNK_SHARE);
}
