/**
 * The performance adapter: how a stage direction is acted on a raccoon.
 *
 * The comedy library speaks its own words (a `ComedyFace`, a
 * `ComedyGesture`, a beat). The characters lane speaks the rig's words (an
 * `Expression`, a `CharacterClip`, `DECISIONS.md` 15 December). This table
 * is the only place the two meet, so the scene never names a clip and a new
 * clip from the characters lane changes one row here.
 *
 * Until the authored clips are built into every model, a clip a model does
 * not carry falls back down `CLIP_FALLBACK` to one it does: the seventeen
 * generated clips for most of the cast, the first ten for the rest. The
 * last link of every chain is a clip every model has.
 */

import { EVERYDAY_CLIP_FALLBACK } from '../handheld/names.js';
import type { AnimHint } from '../interactions.js';
import type { CharacterClip } from '../clips/authored.js';
import { STAND_CLIP_NAMES, type StandClip } from '../clips/standing.js';
import type { Expression } from '../face/expressions.js';
import type {
  ComedyFace,
  ComedyGesture,
  ComedyMark,
  StageDirection,
  Tone,
  UseVerb,
} from './types.js';

/** Anything the rig can be asked to play standing still. */
export type StageClip = CharacterClip | AnimHint | 'idle';

/** The library's faces, in the characters lane's words. */
export const FACE_EXPRESSION: Readonly<Record<ComedyFace, Expression>> = {
  wide: 'surprised',
  guilty: 'guilty',
  chewing: 'hungry',
  shock: 'surprised',
  smug: 'smug',
  sleepy: 'sleepy',
  cross: 'angry',
  happy: 'happy',
};

/** A mark over the head says how it landed; the face says it too. */
export const MARK_EXPRESSION: Readonly<Partial<Record<ComedyMark, Expression>>> = {
  sweat: 'embarrassed',
  stress: 'frustrated',
  question: 'surprised',
  exclaim: 'surprised',
  anger: 'angry',
  zzz: 'sleepy',
  heart: 'happy',
  idea: 'happy',
  stars: 'surprised',
};

/** Each gesture as a clip. */
export const GESTURE_CLIP: Readonly<Record<ComedyGesture, StageClip>> = {
  shrug: 'shrug',
  point: 'argue-point',
  facepalm: 'facepalm',
  'slow-clap': 'cheer',
  argue: 'argue',
  film: 'phone',
  'phone-call': 'fake-call',
  chew: 'eat',
  sniff: 'look-around',
  yawn: 'shiver',
  stretch: 'jump',
  'tap-foot': 'hands-hips',
  'cross-arms': 'hands-hips',
  whistle: 'listen',
  clipboard: 'talk',
  'blow-whistle': 'talk',
  waft: 'wave',
};

/** How a line is said, as a body: a shout is an argument. */
export const TONE_CLIP: Readonly<Record<Tone, StageClip>> = {
  calm: 'talk',
  loud: 'argue',
  whisper: 'talk',
  sing: 'dance',
};

/** How a gesture is held while a line is said over it: the hands stay where they were. */
export const HELD_GESTURES: readonly ComedyGesture[] = ['film', 'phone-call', 'cross-arms'];

/** The face a beat brings with it, when the beat does not name one. */
export const BEAT_EXPRESSION: Readonly<Partial<Record<StageDirection['beat'], Expression>>> = {
  freeze: 'surprised',
  hide: 'guilty',
  eat: 'hungry',
  slip: 'surprised',
  fall: 'frustrated',
};

/** A model with no standing clip of its own stands in the generated idle. */
function standFallbacks(): Record<StandClip, readonly StageClip[]> {
  const chains: Partial<Record<StandClip, readonly StageClip[]>> = {};
  for (const name of STAND_CLIP_NAMES) chains[name] = ['idle'];
  return chains as Record<StandClip, readonly StageClip[]>;
}

/**
 * What a model plays when it does not carry a clip, nearest first. Every
 * chain ends on one of the ten clips every raccoon model carries.
 */
export const CLIP_FALLBACK: Readonly<Record<StageClip, readonly StageClip[]>> = {
  /* The authored clips, until the characters lane builds them into the rig. */
  'sleep-bed': ['lie'],
  'bed-in': ['lie'],
  'bed-in-right': ['lie'],
  'bed-sleep': ['lie'],
  'bed-sleep-right': ['lie'],
  'seat-in': ['sit'],
  ...standFallbacks(),
  'sleep-sofa': ['sit'],
  argue: ['push', 'reach'],
  'argue-point': ['reach'],
  'hands-hips': ['lean', 'idle'],
  'react-jump': ['jump', 'reach'],
  cheer: ['dance', 'wave', 'idle'],
  facepalm: ['reach'],
  laugh: ['dance', 'idle'],
  shrug: ['wave', 'idle'],
  talk: ['idle'],
  listen: ['idle'],
  hug: ['carry', 'reach'],
  'hug-held': ['hug'],
  'high-five': ['wave', 'reach'],
  'high-five-left': ['wave', 'reach'],
  'hand-over': ['carry', 'reach'],
  receive: ['reach'],
  sneak: ['idle'],
  'slip-fall': ['jump', 'lie'],
  'hide-behind-back': ['carry', 'idle'],
  'fake-call': ['phone', 'stand-use'],
  'caught-freeze': ['idle'],
  'double-take': ['look-around', 'idle'],
  'eye-roll': ['look-around', 'idle'],
  shiver: ['idle'],
  /* The acting clips (`clips/acting.ts`). */
  'car-enter': ['sit'],
  drive: ['sit'],
  seated: ['sit'],
  'aisle-walk': ['idle'],
  'seat-slide': ['sit'],
  'seated-talk': ['sit'],
  'seated-listen': ['sit'],
  'seated-argue': ['sit'],
  'seated-sip': ['sit'],
  'seated-phone': ['sit'],
  'seated-doze': ['sit'],
  'seat-belt': ['sit'],
  'seat-unbelt': ['sit'],
  'car-seated': ['sit'],
  'car-seated-rear': ['sit'],
  'car-belt': ['sit'],
  'car-belt-rear': ['sit'],
  'car-unbelt': ['sit'],
  'car-unbelt-rear': ['sit'],
  'car-exit': ['sit'],
  'pose-arms-folded': ['idle'],
  'pose-nod': ['idle'],
  'pose-flex': ['jump', 'idle'],
  'pose-wink': ['wave', 'idle'],
  'phone-type': ['phone', 'stand-use'],
  'trolley-push': ['push', 'reach'],
  'dance-groove': ['dance', 'idle'],
  'dance-party': ['dance', 'idle'],
  'desk-type': ['stand-use'],
  'wand-scan': ['reach'],
  sweep: ['scrub'],
  'bar-serve': ['stand-use', 'reach'],
  cook: ['stand-use'],
  marshal: ['wave', 'idle'],
  'load-bag': ['carry', 'reach'],
  'press-button': ['reach'],
  'button-mash': ['reach'],
  'door-knock': ['reach'],
  /* The chore clips (`clips/chores.ts`). */
  'pick-up': ['reach'],
  'sweep-floor': ['scrub'],
  dustpan: ['reach'],
  'wipe-counter': ['scrub'],
  'fold-laundry': ['scrub'],
  'carry-basket': ['carry', 'idle'],
  'water-plant': ['reach'],
  'shake-rug': ['stand-use'],
  'scrub-pot': ['scrub'],
  'broom-guitar': ['dance', 'idle'],
  'basket-squat': ['carry', 'idle'],
  'sock-sniff': ['reach'],
  'crouch-hide': ['idle'],
  'plug-in': ['reach'],
  'press-remote': ['reach'],
  /* The everyday clips (`handheld/`): a thing in the paw. */
  ...EVERYDAY_CLIP_FALLBACK,
  /* The generated clips only seven models carry. */
  'look-around': ['idle'],
  phone: ['stand-use'],
  dance: ['idle'],
  wave: ['idle'],
  carry: ['idle'],
  push: ['reach'],
  jump: ['reach'],
  /* The ten every model carries. */
  idle: [],
  sit: [],
  lie: [],
  scrub: [],
  reach: [],
  'stand-use': [],
  lean: [],
  eat: [],
};

/** A clip and every stand-in for it, nearest first, ending on one every model has. */
export function clipChain(clip: StageClip): readonly StageClip[] {
  return [clip, ...CLIP_FALLBACK[clip]];
}

/** What using a thing looks like. */
export const USE_CLIP: Readonly<Record<UseVerb, StageClip>> = {
  open: 'reach',
  close: 'reach',
  switch: 'reach',
  sit: 'sit',
  lie: 'lie',
  cook: 'stand-use',
  knock: 'door-knock',
  search: 'look-around',
};

/** The beats that are a body before they are anything else. */
export const BEAT_CLIP: Readonly<Partial<Record<StageDirection['beat'], StageClip>>> = {
  freeze: 'caught-freeze',
  hide: 'hide-behind-back',
  eat: 'eat',
  slip: 'slip-fall',
  fall: 'slip-fall',
};
