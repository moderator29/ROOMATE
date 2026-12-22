/**
 * What the body does for each interaction: the clip that plays while the
 * action runs, in phases across its length. A raccoon sweeping holds the
 * broom for the strokes and crouches to the dustpan for the last of it; a
 * raccoon plugging in the TV bends to the socket.
 *
 * The player, the roommates and anybody else the sim puts to work read this
 * one table (`bodyClipAt`), so the same chore looks the same whoever does
 * it. An interaction not listed plays its `anim` hint, as it always did.
 */

import type { AuthoredClip, CharacterClip } from './authored.js';
import type { HandTool } from './handTools.js';
import type { ObjectKind } from '../apartment/types.js';
import { FLOOR_DIRT } from '../apartment/floorDirt.js';

export interface BodyPhase {
  /** The share of the action this phase runs to, 0 to 1. */
  readonly until: number;
  readonly clip: AuthoredClip;
}

export const BODY_WORK: Readonly<Record<string, readonly BodyPhase[]>> = {
  'sweep-floor': [
    { until: FLOOR_DIRT.sweepShare, clip: 'sweep-floor' },
    { until: 1, clip: 'dustpan' },
  ],
  'tv-plug-in': [{ until: 1, clip: 'plug-in' }],
  'tv-unplug': [{ until: 1, clip: 'plug-in' }],
  'fan-on': [{ until: 1, clip: 'plug-in' }],
  'fan-off': [{ until: 1, clip: 'plug-in' }],
  'ac-on': [{ until: 1, clip: 'press-remote' }],
  'ac-off': [{ until: 1, clip: 'press-remote' }],
  'collect-crockery': [{ until: 1, clip: 'pick-up' }],
  'check-post': [{ until: 1, clip: 'pick-up' }],
  'bins-out': [{ until: 1, clip: 'pick-up' }],
  'washer-unload': [{ until: 1, clip: 'pick-up' }],
  'slippers-on': [{ until: 1, clip: 'pick-up' }],
  'laundry-fold': [{ until: 1, clip: 'fold-laundry' }],
  'rack-fold': [{ until: 1, clip: 'fold-laundry' }],
  'basket-sort': [{ until: 1, clip: 'basket-squat' }],
  'water-plant': [{ until: 1, clip: 'water-plant' }],
  'rug-shake': [{ until: 1, clip: 'shake-rug' }],
  'tidy-surfaces': [{ until: 1, clip: 'wipe-counter' }],
  'table-clear': [{ until: 1, clip: 'wipe-counter' }],
  'desk-clear': [{ until: 1, clip: 'wipe-counter' }],
  'hob-scrub': [{ until: 1, clip: 'wipe-counter' }],
  'bowl-wash': [{ until: 1, clip: 'scrub-pot' }],
  'drainer-clear': [{ until: 1, clip: 'scrub-pot' }],
};

/**
 * What the thing in the paw is, for an interaction whose clip picks
 * something up: the post is letters, the crockery a mug.
 */
export const PICKED_UP: Readonly<Record<string, HandTool>> = {
  'check-post': 'letters',
  'collect-crockery': 'mug',
  'bins-out': 'bin-bag',
  'washer-unload': 'sock',
  'slippers-on': 'sock',
};

/** A thing that stays in his paws after the pick-up, and what he puts it down at. */
export interface TakenAlong {
  readonly tool: HandTool;
  readonly downAt: ObjectKind;
}

export const TAKEN_ALONG: Readonly<Record<string, TakenAlong>> = {
  'bins-out': { tool: 'bin-bag', downAt: 'door' },
  'collect-crockery': { tool: 'mug', downAt: 'sink' },
};

/** The clip for an interaction at a share of its way through, or null for its hint. */
export function bodyClipAt(interactionId: string, progress: number): CharacterClip | null {
  const phases = BODY_WORK[interactionId];
  if (phases === undefined) return null;
  const share = Math.min(1, Math.max(0, progress));
  return (
    phases.find((phase) => share < phase.until)?.clip ?? phases[phases.length - 1]?.clip ?? null
  );
}
