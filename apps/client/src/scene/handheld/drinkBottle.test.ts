/**
 * The bottle of water, measured on real bodies: the shipped models posed
 * by the real clip with the real driver placing the bottle
 * (`handheld.testkit.ts`). What a person would look for in the strip, as
 * numbers: it stands upright until a paw takes it and does not jump as it
 * changes owner; the paw is on it; the other paw reaches the cap; its rim
 * comes to his mouth, tipped as a bottle is drunk from; it is not inside
 * him; and it is emptier after.
 *
 * Six builds, the short-armed Boss first: he is the hardest (his arm is
 * at full stretch with the rim at his lips).
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { Vector3 } from 'three';
import { CHARACTERS, HANDHELD_CUES, HANDHELD_PROPS } from '@roomate/content';
import { aroundThing, loadPerformer, type Moment, type Performer } from './handheld.testkit.ts';

const BUILDS = ['boss', 'billpayer', 'landlord', 'bosslady', 'cook', 'freeloader'] as const;
const CAST = CHARACTERS.filter(
  (c): c is typeof c & { model: string } =>
    c.model !== null && (BUILDS as readonly string[]).includes(c.id),
);

const BOTTLE = HANDHELD_PROPS['water-bottle'];
const [, TALL] = BOTTLE.size;
const RADIUS = BOTTLE.size[0] / 2;
const RIM: readonly [number, number, number] = [0, TALL, 0];
const cue = HANDHELD_CUES['drink-bottle']?.props[0];
const TAKE = cue?.take ?? 0;
const RELEASE = cue?.release ?? 0;

/** Which way the bottle's own up points, in the world. */
function upOf(moment: Moment): Vector3 {
  const bottle = moment.thing('water-bottle');
  return bottle
    .point(RIM)
    .sub(bottle.point([0, 0, 0]))
    .normalize();
}

/** The nearest the right paw's skin comes to the bottle's axis, along its barrel. */
function pawToAxis(moment: Moment): number {
  const bottle = moment.thing('water-bottle');
  return Math.min(
    ...moment.paw('Right').map((point) => {
      const { up, out } = aroundThing(bottle, point);
      return up > 0.02 && up < TALL - 0.02 ? out : Number.POSITIVE_INFINITY;
    }),
  );
}

/** A cuff bunched at a bent wrist lies on what the paw holds: this far round the joint is not his body, metres. */
const CUFF_M = 0.12;

/** How much of him that is not a paw or its cuff is deep inside the bottle's barrel. */
function insideBarrel(moment: Moment): number {
  const bottle = moment.thing('water-bottle');
  const paws = new Set([...moment.paw('Right'), ...moment.paw('Left')]);
  const wrist = moment.joint('mixamorigRightHand');
  return moment.points.filter((point) => {
    if (paws.has(point) || point.distanceTo(wrist) < CUFF_M) return false;
    const { up, out } = aroundThing(bottle, point);
    return up > 0 && up < TALL * 0.68 && out < RADIUS * 0.7;
  }).length;
}

describe.each(CAST)('$id drinks a bottle of water', ({ id, model }) => {
  let he: Performer;
  beforeAll(async () => {
    he = await loadPerformer(model);
  }, 120_000);

  it('finds it standing upright in front of him, full and capped', () => {
    const before = he.at('drink-bottle', 0.3);
    const bottle = before.thing('water-bottle');
    expect(bottle.seen).toBe(true);
    expect(upOf(before).y).toBeGreaterThan(0.999);
    expect(bottle.state?.level).toBe(1);
    expect(bottle.state?.open).toBe(false);
    /* Its own cap is not drawn a second time while it is on. */
    expect(before.thing('bottle-cap').seen).toBe(false);
  });

  it('does not jump as the paw takes it, or as he lets it go', () => {
    for (const at of [TAKE, RELEASE]) {
      const before = he.at('drink-bottle', at - 0.02).thing('water-bottle');
      const after = he.at('drink-bottle', at + 0.02).thing('water-bottle');
      expect(before.point([0, 0, 0]).distanceTo(after.point([0, 0, 0]))).toBeLessThan(0.012);
      expect(before.point(RIM).distanceTo(after.point(RIM))).toBeLessThan(0.02);
    }
  });

  it('has the paw on the bottle the whole time he holds it, not near it', () => {
    for (const at of [TAKE + 0.05, 2.3, 3.4, 4.7, 6.8, 8.0, RELEASE - 0.05]) {
      /* Touching: skin at the glass or a little sunk in, never a gap. */
      expect(pawToAxis(he.at('drink-bottle', at))).toBeLessThan(RADIUS + 0.004);
    }
  });

  it('holds it upright for the other paw, which reaches the cap', () => {
    const twist = he.at('drink-bottle', 2.32);
    expect(upOf(twist).y).toBeGreaterThan(0.98);
    const cap = twist.thing('bottle-cap');
    expect(cap.seen).toBe(true);
    expect(twist.thing('water-bottle').state?.open).toBe(true);
    const near = Math.min(...twist.paw('Left').map((p) => p.distanceTo(cap.point([0, 0.009, 0]))));
    expect(near).toBeLessThan(0.04);
    /* The cap comes off the bottle's own top, not from somewhere else. */
    const justOff = he.at('drink-bottle', 2.31);
    const [, capTall] = HANDHELD_PROPS['bottle-cap'].size;
    expect(
      justOff
        .thing('bottle-cap')
        .point([0, capTall, 0])
        .distanceTo(justOff.thing('water-bottle').point(RIM)),
    ).toBeLessThan(0.012);
  });

  it('brings the rim to his mouth, tipped base-up toward his face', () => {
    for (const at of [4.2, 4.7, 6.8]) {
      const sip = he.at('drink-bottle', at);
      const bottle = sip.thing('water-bottle');
      expect(bottle.point(RIM).distanceTo(sip.mouth)).toBeLessThan(0.04);
      const up = upOf(sip);
      expect(up.y).toBeLessThan(-0.1);
      const toFace = sip.mouth
        .clone()
        .sub(bottle.point([0, 0, 0]))
        .normalize();
      expect(up.dot(toFace)).toBeGreaterThan(0.85);
    }
  });

  it('keeps the bottle out of his head and body', () => {
    for (const at of [1.2, 2.3, 3.4, 4.7, 5.6, 6.8, 8.0]) {
      expect(insideBarrel(he.at('drink-bottle', at))).toBeLessThanOrEqual(4);
    }
  });

  it('is emptier after every swallow, and capped again before it goes back', () => {
    const levels = [3.0, 3.8, 4.3, 5.0, 7.0].map(
      (at) => he.at('drink-bottle', at).thing('water-bottle').state?.level ?? 1,
    );
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] ?? 1).toBeLessThan(levels[i - 1] ?? 1);
    }
    expect(he.at('drink-bottle', 8.4).thing('water-bottle').state?.open).toBe(false);
    expect(upOf(he.at('drink-bottle', 9.6)).y).toBeGreaterThan(0.999);
  });

  it('spills when it goes down the wrong way, and swings the bottle clear', () => {
    const cough = he.at('drink-bottle-splutter', 4.5);
    const bottle = cough.thing('water-bottle');
    expect(bottle.state?.splash ?? 9).toBeLessThan(0.3);
    expect(bottle.point(RIM).distanceTo(cough.mouth)).toBeGreaterThan(0.12);
    expect(insideBarrel(cough)).toBeLessThanOrEqual(4);
  });

  it('is tipped base over mouth for as long as he drinks, further the less there is', () => {
    const rise = (at: number): number => {
      const bottle = he.at('drink-bottle-greedy', at).thing('water-bottle');
      const up = bottle.point([0, 0, 0]).y - bottle.point([0, 0.236, 0]).y;
      return (
        (Math.asin(up / bottle.point([0, 0, 0]).distanceTo(bottle.point([0, 0.236, 0]))) * 180) /
        Math.PI
      );
    };
    /* How far is his arm's to say; the Freeloader, whose drink this is, has the arm for it. */
    const more = id === 'freeloader' ? 8 : 5;
    expect(rise(3.8)).toBeGreaterThan(12);
    expect(rise(4.6) - rise(3.8)).toBeGreaterThan(more);
    expect(rise(6.1)).toBeGreaterThan(id === 'freeloader' ? 45 : 10);
  });
});
