/**
 * The everyday clips, as key poses: a thing picked up and used the way a
 * person uses it. Written against the conventions of `clips/keys.ts` (read
 * its header): +x is his left, `dir` aims a part in his own frame.
 *
 * What the keys cannot know is fitted to each body: the paw is carried to
 * his own mouth as the clip is built (`rPawToMouth`, with `toMouth` saying
 * which point of the thing meets his lips), and to the thing itself as the
 * clip plays (`scene/handheld/`, from `handheld/cues.ts`). So the keys only
 * have to put the arm near, and say what the rest of him does meanwhile.
 */

import type { Expression } from '../face/expressions.js';
import type { AuthoredClipDef, KeyPose } from '../clips/keys.js';
import { STAND, k } from '../clips/kit.js';
import type { EverydayClip } from './names.js';
import { pawDirection, pawPoint, type PawVec } from './paw.js';
import { HANDHELD_PROPS, type HandheldPropId } from './props.js';

/** Which point of a held thing goes to his lips, and how it lies there. */
function toMouth(prop: HandheldPropId, tilt: PawVec): NonNullable<AuthoredClipDef['toMouth']> {
  const { grip, mouth } = HANDHELD_PROPS[prop];
  if (mouth === undefined) throw new Error(`${prop} has no end that goes to a mouth`);
  return { point: pawPoint(grip, mouth.point), axis: pawDirection(grip, mouth.axis), tilt };
}

/** Leaning in to something on the worktop in front of him, eyes on it. */
const LEAN_IN: KeyPose = { spine: { x: 9 }, chest: { x: 5 }, head: { x: 10 } };

/** The right paw out to the thing in front of him. The arm is solved onto it as he plays. */
const R_REACH: KeyPose = {
  rArm: { dir: [-0.1, -0.5, 0.86] },
  rFore: { dir: [0.05, -0.45, 0.89] },
  rHand: { x: 0 },
};

/** A thing held in the right paw in front of the chest. */
const R_CHEST: KeyPose = {
  rArm: { dir: [-0.24, -0.84, 0.48] },
  rFore: { dir: [0.3, 0.2, 0.93] },
  rHand: { x: 0 },
};

/** The right paw at his mouth: fitted to his own mouth as the clip is built. */
const R_MOUTH: KeyPose = {
  chest: { y: 12 },
  upperChest: { y: 8 },
  rShoulder: { dir: [-0.42, 0.55, 0.72] },
  rArm: { dir: [0.2, 0.0, 0.98] },
  rFore: { dir: [0.2, 0.8, 0.55] },
  rHand: { x: -50, z: -35 },
  rPawToMouth: 1,
};

/** The left paw over the top of what the right holds at the chest: a cap, a lid. */
const L_TO_TOP: KeyPose = {
  lArm: { dir: [0.2, -0.7, 0.68] },
  lFore: { dir: [-0.45, 0.5, 0.74] },
};

/** The left paw low in front, holding something small out of the way. */
const L_ASIDE: KeyPose = {
  lArm: { dir: [0.3, -0.86, 0.4] },
  lFore: { dir: [0.12, -0.25, 0.96] },
};

/** Head tipped back to drink: `back` is degrees. */
function tipped(back: number): KeyPose {
  return { neck: { x: -back * 0.4 }, head: { x: -back, y: -8 }, spine: { x: -back * 0.15 } };
}

/** A bottle taken, its cap off, and the first two swallows: how both drinks begin. */
const BOTTLE_UP: AuthoredClipDef['keys'] = [
  k(0, STAND),
  k(0.55, STAND, LEAN_IN, R_REACH),
  k(0.9, STAND, LEAN_IN, R_REACH),
  k(1.15, STAND, LEAN_IN, R_REACH, { head: { x: 12 } }),
  k(1.8, STAND, R_CHEST, L_TO_TOP, { spine: { x: 3 }, head: { x: 14 } }),
  k(2.05, STAND, R_CHEST, L_TO_TOP, { head: { x: 14 } }),
  k(2.3, STAND, R_CHEST, L_TO_TOP, { head: { x: 14 }, lHand: { z: -28 } }),
  k(2.8, STAND, R_CHEST, L_ASIDE, { head: { x: 4 } }),
  k(3.3, STAND, R_MOUTH, L_ASIDE, tipped(6)),
  k(3.7, STAND, R_MOUTH, L_ASIDE, tipped(10)),
  k(4.2, STAND, R_MOUTH, L_ASIDE, tipped(13)),
];

const BOTTLE_TILT: PawVec = [0.38, -0.3, -0.87];

/** Doubled over a cough: `deep` is degrees. */
function coughing(deep: number): KeyPose {
  return {
    spine: { x: deep * 0.55 },
    chest: { x: deep * 0.45 },
    neck: { x: deep * 0.3 },
    head: { x: deep * 0.5 },
    lShoulder: { z: -6 },
    rShoulder: { z: 6 },
  };
}

/** The bottle held well away from a cough, out to his right. */
const R_AWAY: KeyPose = {
  rArm: { dir: [-0.62, -0.62, 0.48] },
  rFore: { dir: [-0.35, 0.1, 0.93] },
  rHand: { x: 0 },
};

/**
 * A sandwich comes at his mouth from his right, across his face more than
 * at it: his mouth is a forearm's length in front of his shoulder, and end
 * on, the shortest arms in the cast could not get it there.
 */
const SANDWICH_TILT: PawVec = [0.82, 0.12, -0.56];

/** Jaw working: a small nod. `down` is 0 or 1. */
function chewing(down: number): KeyPose {
  return { neck: { x: 1 + down * 2 }, head: { x: 2 + down * 4 } };
}

/** Chewing from `from` for `beats` nods, the right arm doing `arm` meanwhile. */
function chew(from: number, beats: number, ...arm: readonly KeyPose[]): AuthoredClipDef['keys'] {
  return Array.from({ length: beats * 2 }, (_, i) =>
    k(from + i * 0.17, STAND, ...arm, chewing(i % 2 === 0 ? 1 : 0)),
  );
}

/** One bite, its teeth closing at `at`: up to his mouth, the head coming to meet it, torn away. */
function bite(at: number): AuthoredClipDef['keys'] {
  return [
    k(at - 0.35, STAND, R_MOUTH, { head: { x: -2 } }),
    k(at - 0.08, STAND, R_MOUTH, { neck: { x: 3 }, head: { x: 5 } }),
    k(at + 0.05, STAND, R_MOUTH, { neck: { x: 3 }, head: { x: 6 } }),
    k(at + 0.28, STAND, R_MOUTH, { neck: { x: -2 }, head: { x: -5, y: 8 } }),
  ];
}

/** Looking down at the floor in front of his feet, shoulders gone. */
const LOOK_AT_FLOOR: KeyPose = {
  spine: { x: 6 },
  chest: { x: 6 },
  neck: { x: 10 },
  head: { x: 16 },
  lShoulder: { z: 5 },
  rShoulder: { z: -5 },
};

/** The paw that had it, still held out where it was, empty. */
const R_EMPTY: KeyPose = {
  rArm: { dir: [-0.3, -0.6, 0.74] },
  rFore: { dir: [0.1, 0.35, 0.93] },
  rHand: { x: 0 },
};

/** A mug at his lips lies less steeply than a bottle: tipped back at him, still mostly upright. */
const MUG_TILT: PawVec = [0.1, 0.62, -0.78];

/**
 * The mug held to be blown on: at his chest, his head brought down to it.
 * Held up under his nose instead it stood inside the widest body's chin.
 */
const R_BLOW: KeyPose = R_CHEST;

/**
 * Head a little down and forward over the mug, blowing. A little: his head
 * is a third of him, and a nod of twenty degrees puts his snout through the
 * mug. `out` is 0 breathing in, 1 at the end of the breath.
 */
function blowing(out: number): KeyPose {
  return {
    spine: { x: 1 + out * 2 },
    chest: { x: 1 + out * 2 },
    neck: { x: 2 + out * 2 },
    head: { x: 3 + out * 4, y: -5 },
  };
}

/** The left paw up in front of a scalded mouth, flapping: `side` is -1 or 1. */
function fanning(side: number): KeyPose {
  return {
    lArm: { dir: [0.3, 0.15, 0.94] },
    lFore: { dir: [-0.55, 0.72, 0.42] },
    lHand: { z: side * 34 },
  };
}

export const EVERYDAY_CLIP_DEFS: Readonly<Record<EverydayClip, AuthoredClipDef>> = {
  /*
   * A bottle of water, the whole of it: the paw out to it, closed on it,
   * brought in; the cap off with the other paw; a long drink with the head
   * going back swallow by swallow; a breath; a short second drink; the cap
   * on; the bottle back where it was.
   */
  'drink-bottle': {
    seconds: 10,
    loop: false,
    toMouth: toMouth('water-bottle', BOTTLE_TILT),
    keys: [
      ...BOTTLE_UP,
      k(4.7, STAND, R_MOUTH, L_ASIDE, tipped(16)),
      k(5.0, STAND, R_MOUTH, L_ASIDE, tipped(12)),
      k(5.5, STAND, R_CHEST, L_ASIDE, { spine: { x: 2 }, head: { x: 0 } }),
      k(5.8, STAND, R_CHEST, L_ASIDE, { chest: { x: -4 }, head: { x: -4 } }),
      k(6.25, STAND, R_MOUTH, L_ASIDE, tipped(9)),
      k(6.8, STAND, R_MOUTH, L_ASIDE, tipped(13)),
      k(7.25, STAND, R_CHEST, L_TO_TOP, { head: { x: 12 } }),
      k(7.6, STAND, R_CHEST, L_TO_TOP, { head: { x: 14 } }),
      k(7.9, STAND, R_CHEST, L_TO_TOP, { head: { x: 14 }, lHand: { z: 28 } }),
      k(8.35, STAND, R_CHEST, { head: { x: 8 } }),
      k(8.85, STAND, LEAN_IN, R_REACH),
      k(9.2, STAND, LEAN_IN, R_REACH),
      k(9.5, STAND, LEAN_IN, R_REACH, { head: { x: 6 } }),
      k(10, STAND),
    ],
  },
  /*
   * The same drink going down the wrong way (COMEDY-LIBRARY: the small
   * daily disaster). Two swallows, then it comes back: he snaps forward,
   * the bottle swung clear of the spray, two coughs, a long look at the
   * bottle as if it did it, cap on, back where it was.
   */
  'drink-bottle-splutter': {
    seconds: 9.4,
    loop: false,
    toMouth: toMouth('water-bottle', BOTTLE_TILT),
    keys: [
      ...BOTTLE_UP,
      k(4.38, STAND, R_AWAY, L_ASIDE, coughing(34)),
      k(4.62, STAND, R_AWAY, L_ASIDE, coughing(16)),
      k(4.86, STAND, R_AWAY, L_ASIDE, coughing(38)),
      k(5.15, STAND, R_AWAY, L_ASIDE, coughing(20)),
      k(5.4, STAND, R_AWAY, L_ASIDE, coughing(30)),
      k(6.0, STAND, R_CHEST, L_ASIDE, { spine: { x: 4 }, head: { x: 6 } }),
      k(6.5, STAND, R_CHEST, L_ASIDE, { head: { x: 16, y: -10 } }),
      k(6.95, STAND, R_CHEST, L_TO_TOP, { head: { x: 16, y: -10 } }),
      k(7.15, STAND, R_CHEST, L_TO_TOP, { head: { x: 14 } }),
      k(7.4, STAND, R_CHEST, L_TO_TOP, { head: { x: 14 }, lHand: { z: 28 } }),
      k(7.85, STAND, R_CHEST, { head: { x: 8 } }),
      k(8.3, STAND, LEAN_IN, R_REACH),
      k(8.6, STAND, LEAN_IN, R_REACH),
      k(8.9, STAND, LEAN_IN, R_REACH, { head: { x: 6 } }),
      k(9.4, STAND),
    ],
  },
  /*
   * A mug of tea. Taken off the worktop, brought up under his nose, blown
   * across twice (the steam leans away); a small sip with the head barely
   * tipping, a breath out, a longer one; set down.
   */
  'sip-mug': {
    seconds: 10.4,
    loop: false,
    toMouth: toMouth('mug', MUG_TILT),
    keys: [
      k(0, STAND),
      k(0.55, STAND, LEAN_IN, R_REACH),
      k(0.9, STAND, LEAN_IN, R_REACH),
      k(1.15, STAND, LEAN_IN, R_REACH, { head: { x: 12 } }),
      k(1.9, STAND, R_CHEST, { head: { x: 14 } }),
      k(2.5, STAND, R_BLOW, blowing(0)),
      k(3.1, STAND, R_BLOW, blowing(1)),
      k(3.45, STAND, R_BLOW, blowing(0)),
      k(4.05, STAND, R_BLOW, blowing(1)),
      k(4.5, STAND, R_BLOW, { head: { x: 8 } }),
      k(5.0, STAND, R_MOUTH, tipped(3)),
      k(5.5, STAND, R_MOUTH, tipped(6)),
      k(6.1, STAND, R_CHEST, { chest: { x: -3 }, head: { x: -3 } }),
      k(6.7, STAND, R_CHEST, { head: { x: 6 } }),
      k(7.2, STAND, R_MOUTH, tipped(4)),
      k(8.0, STAND, R_MOUTH, tipped(9)),
      k(8.6, STAND, R_CHEST, { head: { x: 2 } }),
      k(9.2, STAND, LEAN_IN, R_REACH),
      k(9.55, STAND, LEAN_IN, R_REACH),
      k(9.85, STAND, LEAN_IN, R_REACH, { head: { x: 6 } }),
      k(10.4, STAND),
    ],
  },
  /*
   * The same mug, drunk by somebody who did not wait. Straight to his
   * lips; it bites; his head goes back and the mug away, tea over the rim;
   * the free paw fans his mouth; then he blows on it, late and at length,
   * and tries again as if it might do it twice.
   */
  'sip-mug-hot': {
    seconds: 10.6,
    loop: false,
    toMouth: toMouth('mug', MUG_TILT),
    keys: [
      k(0, STAND),
      k(0.55, STAND, LEAN_IN, R_REACH),
      k(0.9, STAND, LEAN_IN, R_REACH),
      k(1.15, STAND, LEAN_IN, R_REACH, { head: { x: 12 } }),
      k(1.8, STAND, R_CHEST, { head: { x: 8 } }),
      k(2.35, STAND, R_MOUTH, tipped(5)),
      k(2.7, STAND, R_MOUTH, tipped(8)),
      k(2.9, STAND, R_AWAY, {
        spine: { x: -8 },
        chest: { x: -6 },
        neck: { x: -6 },
        head: { x: -14 },
      }),
      k(3.25, STAND, R_AWAY, fanning(1), { spine: { x: -4 }, head: { x: -8 } }),
      k(3.45, STAND, R_AWAY, fanning(-1), { head: { x: -6 } }),
      k(3.65, STAND, R_AWAY, fanning(1), { head: { x: -6 } }),
      k(3.85, STAND, R_AWAY, fanning(-1), { head: { x: -4 } }),
      k(4.05, STAND, R_AWAY, fanning(1), { head: { x: -4 } }),
      k(4.25, STAND, R_AWAY, fanning(-1), { head: { x: -2 } }),
      k(4.45, STAND, R_AWAY, fanning(1), { head: { x: 0 } }),
      k(5.0, STAND, R_CHEST, { head: { x: 14 } }),
      k(5.6, STAND, R_BLOW, blowing(0)),
      k(6.3, STAND, R_BLOW, blowing(1)),
      k(6.65, STAND, R_BLOW, blowing(0)),
      k(7.35, STAND, R_BLOW, blowing(1)),
      k(7.8, STAND, R_BLOW, { head: { x: 8 } }),
      k(8.3, STAND, R_MOUTH, tipped(2)),
      k(8.75, STAND, R_MOUTH, tipped(4)),
      k(9.2, STAND, R_CHEST, { head: { x: 6 } }),
      k(9.6, STAND, LEAN_IN, R_REACH),
      k(9.9, STAND, LEAN_IN, R_REACH),
      k(10.15, STAND, LEAN_IN, R_REACH, { head: { x: 6 } }),
      k(10.6, STAND),
    ],
  },
  /*
   * A sandwich. Taken off the worktop and looked at the way food is looked
   * at; three bites, each one his head coming to meet it and tearing away,
   * with chewing between while the sandwich waits at his chest and gets
   * shorter; the last of it put back.
   */
  'eat-sandwich': {
    seconds: 10.2,
    loop: false,
    toMouth: toMouth('sandwich', SANDWICH_TILT),
    keys: [
      k(0, STAND),
      k(0.55, STAND, LEAN_IN, R_REACH),
      k(0.9, STAND, LEAN_IN, R_REACH),
      k(1.15, STAND, LEAN_IN, R_REACH, { head: { x: 12 } }),
      k(1.75, STAND, R_CHEST, { head: { x: 10 } }),
      ...bite(2.5),
      k(3.05, STAND, R_CHEST, chewing(0)),
      ...chew(3.2, 4, R_CHEST),
      ...bite(4.9),
      k(5.45, STAND, R_CHEST, chewing(0)),
      ...chew(5.6, 3, R_CHEST),
      ...bite(7.2),
      k(7.75, STAND, R_CHEST, chewing(0)),
      ...chew(7.9, 2, R_CHEST),
      k(8.7, STAND, R_CHEST, { head: { x: 6 } }),
      k(9.1, STAND, LEAN_IN, R_REACH),
      k(9.4, STAND, LEAN_IN, R_REACH),
      k(9.7, STAND, LEAN_IN, R_REACH, { head: { x: 6 } }),
      k(10.2, STAND),
    ],
  },
  /*
   * One good bite. On the way up for the second it is simply not in his
   * paw any more. He watches it land, looks at his paw, looks at the
   * floor, and stands there with it.
   */
  'eat-sandwich-drop': {
    seconds: 9.2,
    loop: false,
    toMouth: toMouth('sandwich', SANDWICH_TILT),
    keys: [
      k(0, STAND),
      k(0.55, STAND, LEAN_IN, R_REACH),
      k(0.9, STAND, LEAN_IN, R_REACH),
      k(1.15, STAND, LEAN_IN, R_REACH, { head: { x: 12 } }),
      k(1.75, STAND, R_CHEST, { head: { x: 10 } }),
      ...bite(2.5),
      k(3.05, STAND, R_CHEST, chewing(0)),
      ...chew(3.2, 3, R_CHEST),
      k(4.3, STAND, R_CHEST, { head: { x: 0 } }),
      k(4.55, STAND, R_EMPTY, { head: { x: -2 }, rHand: { x: 30 } }),
      k(4.75, STAND, R_EMPTY, { head: { x: 8 } }),
      k(5.1, STAND, R_EMPTY, LOOK_AT_FLOOR),
      k(6.0, STAND, R_EMPTY, LOOK_AT_FLOOR),
      k(6.5, STAND, R_EMPTY, { head: { x: 12, y: -22 } }),
      k(7.1, STAND, R_EMPTY, { head: { x: 12, y: -22 } }),
      k(7.6, STAND, LOOK_AT_FLOOR),
      k(8.6, STAND, LOOK_AT_FLOOR, { spine: { x: 9 } }),
      k(9.2, STAND),
    ],
  },
};

/** The face each wears when nobody has asked for one, by seconds into it. */
export const EVERYDAY_CLIP_FACES: Readonly<
  Record<EverydayClip, readonly { readonly at: number; readonly expression: Expression }[]>
> = {
  'drink-bottle': [
    { at: 0, expression: 'neutral' },
    { at: 5.3, expression: 'happy' },
    { at: 6.2, expression: 'neutral' },
    { at: 7.1, expression: 'happy' },
  ],
  'drink-bottle-splutter': [
    { at: 0, expression: 'neutral' },
    { at: 4.3, expression: 'gasp' },
    { at: 4.7, expression: 'disgusted' },
    { at: 5.9, expression: 'embarrassed' },
    { at: 6.4, expression: 'suspicious' },
    { at: 7.6, expression: 'deadpan' },
  ],
  'sip-mug': [
    { at: 0, expression: 'neutral' },
    { at: 5.9, expression: 'happy' },
    { at: 6.9, expression: 'neutral' },
    { at: 8.4, expression: 'happy' },
  ],
  'eat-sandwich': [
    { at: 0, expression: 'neutral' },
    { at: 1.2, expression: 'hungry' },
    { at: 2.9, expression: 'happy' },
    { at: 8.6, expression: 'smug' },
  ],
  'eat-sandwich-drop': [
    { at: 0, expression: 'neutral' },
    { at: 1.2, expression: 'hungry' },
    { at: 2.9, expression: 'happy' },
    { at: 4.55, expression: 'gasp' },
    { at: 5.2, expression: 'sad' },
    { at: 6.5, expression: 'suspicious' },
    { at: 7.6, expression: 'pleading' },
  ],
  'sip-mug-hot': [
    { at: 0, expression: 'neutral' },
    { at: 2.8, expression: 'gasp' },
    { at: 3.2, expression: 'crying-laughing' },
    { at: 4.6, expression: 'frustrated' },
    { at: 5.4, expression: 'suspicious' },
    { at: 8.9, expression: 'nervous' },
    { at: 9.4, expression: 'deadpan' },
  ],
};
