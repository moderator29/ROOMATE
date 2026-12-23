/**
 * No raccoon puts an arm through himself.
 *
 * Every clip, on every body, with the mood that goes over it in the game: a
 * paw or a forearm in his trunk, or an arm in his head, is a fault, and so is
 * a pointing paw over his chin or behind his chest. Where a paw is on him on
 * purpose, `armsMeant.testkit.ts` says why.
 *
 * It started with faults in it, and `armsKnown.json` names every one with its
 * depth. Until `CEILING_SET` that list is a note: the walk and the armpits are
 * changing under it (22 December), and it is measured again when both are in.
 * From then on a new one fails here, and so does a known one that has got deeper.
 * One that has been put right fails too, until its line is taken out: the
 * list only gets shorter.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { AUTHORED_CLIPS, CHARACTERS, EXPRESSION_POSTURE, standClipFor } from '@roomate/content';
import { armsCheck, clipsOf, type ArmsCheck, type Buried } from './armsClear.testkit.ts';
import { isBuried, isMeant } from './armsMeant.testkit.ts';
import known from './armsKnown.json' with { type: 'json' };

/** Whether `armsKnown.json` was measured on the finished walk and armpits, and holds. */
const CEILING_SET = false;

/** How much deeper is deeper, and not a rounding: centimetres. */
const SLACK_CM = 1;
/** As far as an arm laid on him presses into his fur, metres. */
const ON_FUR_M = 0.08;

const FAMILIES: Readonly<Record<string, RegExp>> = {
  bed: /^(bed|sleep)/,
  seat: /^(seat|car-)/,
  talk: /^(argue|hands|react|cheer|facepalm|laugh|shrug|talk|listen|hug|high|hand-over|receive|stand|pose)/,
  work: /^(pick|dustpan|wipe|fold|carry|water|scrub|broom|basket|sweep|cook|bar|desk|plug|press|button|load|trolley)/,
};
const familyOf = (clip: string): string =>
  Object.keys(FAMILIES).find((name) => FAMILIES[name]?.test(clip) === true) ?? 'other';

const key = ({ clip, mood, who, what }: (typeof known)[number] | Buried): string =>
  `${clip}${mood === null ? '' : ` (${mood})`} / ${who} / ${what}`;
const KNOWN = new Map(known.map((fault) => [key(fault), fault.cm]));

/** What is new or deeper among these faults, and which of the known ones they cover. */
function judge(found: readonly Buried[]): { worse: string[]; seen: Set<string> } {
  const seen = new Set<string>();
  const worse: string[] = [];
  for (const fault of found) {
    if (!isBuried(fault) || isMeant(fault)) continue;
    const name = key(fault);
    const cm = fault.depth * 100;
    const was = KNOWN.get(name);
    seen.add(name);
    if (was !== undefined && cm <= was + SLACK_CM) continue;
    const before = was === undefined ? 'new' : `was ${String(was)}`;
    worse.push(`${name}: ${cm.toFixed(1)} cm at ${fault.at.toFixed(2)} s, ${before}`);
  }
  return { worse, seen };
}

const PUT_RIGHT = 'put right: take these out of armsKnown.json';

describe('arms clear of his own body', () => {
  const bodies: ArmsCheck[] = [];
  beforeAll(async () => {
    for (const { id, model } of CHARACTERS)
      if (model !== null) bodies.push(await armsCheck(id, model));
  }, 180_000);

  it('never folds a pointing arm into his own face', () => {
    const inFace = bodies
      .flatMap((body) => body.sweep('argue-point'))
      .filter((fault) => isBuried(fault) && !isMeant(fault))
      .filter(({ what }) => what.endsWith('in head') || what.startsWith('pointing'));
    expect(inFace).toEqual([]);
  }, 180_000);

  /* On a sofa there is no cover over it: his top arm lay a hand's length inside his side (23 December). */
  it('sleeps with his top arm over his side, not in it', () => {
    const inside = bodies.flatMap((body) =>
      (['right', 'left'] as const).flatMap((top) =>
        body
          .sweep(top === 'right' ? 'bed-sleep' : 'bed-sleep-right')
          .filter(
            ({ what }) => what === `${top} forearm in torso` || what === `${top} hand in torso`,
          )
          .filter((fault) => isBuried(fault) || fault.depth > ON_FUR_M)
          .map(({ who, what, depth }) => `${who} ${what} ${depth.toFixed(3)}`),
      ),
    );
    expect(inside).toEqual([]);
  }, 180_000);

  it.runIf(CEILING_SET).each([...Object.keys(FAMILIES), 'other'])(
    'in the %s clips',
    (family) => {
      const { worse, seen } = judge(
        bodies.flatMap((body) =>
          clipsOf(body.who)
            .filter((clip) => familyOf(clip) === family)
            .flatMap((clip) => body.sweep(clip)),
        ),
      );
      expect(worse).toEqual([]);
      const mine = known.filter(({ clip, mood }) => mood === null && familyOf(clip) === family);
      expect(
        mine.map(key).filter((name) => !seen.has(name)),
        PUT_RIGHT,
      ).toEqual([]);
    },
    180_000,
  );

  it.runIf(CEILING_SET)(
    'stood there in every mood he has',
    () => {
      const { worse, seen } = judge(
        bodies.flatMap((body) =>
          Object.keys(EXPRESSION_POSTURE).flatMap((mood) =>
            body.sweep(standClipFor(body.who), mood),
          ),
        ),
      );
      expect(worse).toEqual([]);
      const mine = known.filter(({ mood }) => mood !== null);
      expect(
        mine.map(key).filter((name) => !seen.has(name)),
        PUT_RIGHT,
      ).toEqual([]);
    },
    180_000,
  );

  it('names no clip that is gone', () => {
    const clips = new Set<string>(AUTHORED_CLIPS);
    expect(known.filter(({ clip }) => !clips.has(clip))).toEqual([]);
  });
});
