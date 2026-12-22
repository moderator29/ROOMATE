/**
 * No raccoon puts an arm through himself.
 *
 * Every clip, on every body, with the mood that goes over it in the game: a
 * paw or a forearm in his trunk, or an arm in his head, is a fault, and so is
 * a pointing paw over his chin or behind his chest. Where a paw is on him on
 * purpose, `armsMeant.testkit.ts` says why.
 *
 * It started with faults in it, and `armsKnown.json` names every one with its
 * depth. A new one fails here, and so does a known one that has got deeper.
 * One that has been put right fails too, until its line is taken out: the
 * list only gets shorter.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { AUTHORED_CLIPS, CHARACTERS } from '@roomate/content';
import { armsCheck, clipsOf, type ArmsCheck } from './armsClear.testkit.ts';
import { isBuried, isMeant } from './armsMeant.testkit.ts';
import known from './armsKnown.json' with { type: 'json' };

/** How much deeper is deeper, and not a rounding: centimetres. */
const SLACK_CM = 1;

const FAMILIES: Readonly<Record<string, RegExp>> = {
  bed: /^(bed|sleep)/,
  seat: /^(seat|car-)/,
  talk: /^(argue|hands|react|cheer|facepalm|laugh|shrug|talk|listen|hug|high|hand-over|receive|stand|pose)/,
  work: /^(pick|dustpan|wipe|fold|carry|water|scrub|broom|basket|sweep|cook|bar|desk|plug|press|button|load|trolley)/,
};
const familyOf = (clip: string): string =>
  Object.keys(FAMILIES).find((name) => FAMILIES[name]?.test(clip) === true) ?? 'other';

const key = (clip: string, who: string, what: string): string => `${clip} / ${who} / ${what}`;
const KNOWN = new Map(known.map(({ clip, who, what, cm }) => [key(clip, who, what), cm]));

describe('arms clear of his own body', () => {
  const bodies: ArmsCheck[] = [];
  beforeAll(async () => {
    for (const { id, model } of CHARACTERS)
      if (model !== null) bodies.push(await armsCheck(id, model));
  }, 180_000);

  it.each([...Object.keys(FAMILIES), 'other'])(
    'in the %s clips',
    (family) => {
      const worse: string[] = [];
      const seen = new Set<string>();
      for (const body of bodies)
        for (const clip of clipsOf(body.who).filter((name) => familyOf(name) === family))
          for (const found of body.sweep(clip)) {
            if (!isBuried(found) || isMeant(found)) continue;
            const name = key(clip, body.who, found.what);
            const cm = found.depth * 100;
            const was = KNOWN.get(name);
            seen.add(name);
            if (was !== undefined && cm <= was + SLACK_CM) continue;
            const before = was === undefined ? 'new' : `was ${String(was)}`;
            worse.push(`${name}: ${cm.toFixed(1)} cm at ${found.at.toFixed(2)} s, ${before}`);
          }
      expect(worse).toEqual([]);
      const right = known
        .filter(({ clip }) => familyOf(clip) === family)
        .map(({ clip, who, what }) => key(clip, who, what))
        .filter((name) => !seen.has(name));
      expect(right, 'put right: take these out of armsKnown.json').toEqual([]);
    },
    180_000,
  );

  it('names no clip that is gone', () => {
    const clips = new Set<string>(AUTHORED_CLIPS);
    expect(known.filter(({ clip }) => !clips.has(clip))).toEqual([]);
  });
});
