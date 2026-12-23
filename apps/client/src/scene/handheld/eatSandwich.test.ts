/**
 * The sandwich, measured on real bodies (as `drinkBottle.test.ts`): lying
 * flat on the worktop and then on his open paw, its end at his mouth for
 * every bite, a bite more gone each time through to the bread, none of it
 * inside him; and the one that gets away: out of his paw, down, and flat
 * on the floor at his feet with one bite out of it.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { Matrix4, type Vector3 } from 'three';
import { PAW, CHARACTERS, HANDHELD_CUES, HANDHELD_PROPS, SANDWICH } from '@roomate/content';
import { loadPerformer, type Moment, type Performer } from './handheld.testkit.ts';

const BUILDS = ['boss', 'billpayer', 'landlord', 'bosslady', 'cook'] as const;
const CAST = CHARACTERS.filter(
  (c): c is typeof c & { model: string } =>
    c.model !== null && (BUILDS as readonly string[]).includes(c.id),
);

const END = HANDHELD_PROPS.sandwich.mouth?.point ?? [0, 0, 0];
const cues = HANDHELD_CUES['eat-sandwich'];
const BITES = cues?.bites ?? [];
const TAKE = cues?.props[0]?.take ?? 0;
const RELEASE = cues?.props[0]?.release ?? 0;
const DROPPED = HANDHELD_CUES['eat-sandwich-drop']?.props[0]?.dropped ?? 0;

/** Every point of him in the sandwich's own frame. */
function inSandwich(moment: Moment, clip = 'sandwich' as const): (point: Vector3) => Vector3 {
  const back = new Matrix4().copy(moment.thing(clip).matrix).invert();
  return (point) => point.clone().applyMatrix4(back);
}

function upOf(moment: Moment): Vector3 {
  const thing = moment.thing('sandwich');
  return thing
    .point([0, 1, 0])
    .sub(thing.point([0, 0, 0]))
    .normalize();
}

/**
 * How high the paw under it comes against its underside: 0 touching, more is
 * sunk in. The ends of his fingers come up its sides, pressed into the
 * bread, so this is the middle of it, where only his palm can be.
 */
function pawUnder(moment: Moment): number {
  const local = inSandwich(moment);
  return Math.max(
    ...moment.paw('Right').map((point) => {
      const at = local(point);
      const under =
        Math.abs(at.x) < SANDWICH.wideM / 2 - 0.02 && Math.abs(at.z) < SANDWICH.longM / 2 - 0.02;
      return under ? at.y : Number.NEGATIVE_INFINITY;
    }),
  );
}

/** How much of him that is not that paw is inside the part of it still uneaten. */
function insideFood(moment: Moment): number {
  const local = inSandwich(moment);
  const paw = new Set(moment.paw('Right'));
  return moment.points.filter((point) => {
    if (paw.has(point)) return false;
    const at = local(point);
    return (
      Math.abs(at.x) < SANDWICH.wideM / 2 - 0.01 &&
      at.y > 0.005 &&
      at.y < SANDWICH.thickM - 0.005 &&
      at.z > -SANDWICH.longM / 2 &&
      /* The front of it is in his mouth when he bites: that is the point. */
      at.z < SANDWICH.longM / 2 - 0.035
    );
  }).length;
}

describe.each(CAST)('$id eats a sandwich', ({ model }) => {
  let he: Performer;
  beforeAll(async () => {
    he = await loadPerformer(model);
  }, 120_000);

  it('picks it up whole and flat, without a jolt, and puts the rest back the same way', () => {
    const before = he.at('eat-sandwich', 0.3);
    expect(before.thing('sandwich').seen).toBe(true);
    expect(before.thing('sandwich').state?.bites).toBe(0);
    expect(upOf(before).y).toBeGreaterThan(0.999);
    for (const at of [TAKE, RELEASE]) {
      const a = he.at('eat-sandwich', at - 0.02).thing('sandwich');
      const b = he.at('eat-sandwich', at + 0.02).thing('sandwich');
      expect(a.point([0, 0, 0]).distanceTo(b.point([0, 0, 0]))).toBeLessThan(0.012);
    }
    expect(upOf(he.at('eat-sandwich', 3.6)).y).toBeGreaterThan(0.98);
  });

  it('carries it on his paw: the paw against its underside, not through it', () => {
    for (const at of [1.75, 2.5, 3.6, 4.9, 6.2, 7.2, 8.6]) {
      const under = pawUnder(he.at('eat-sandwich', at));
      /* No further under the middle of it than the hollow of a cupped paw: that he touches it is `everydayClips.test.ts`. */
      expect(under).toBeGreaterThan(-PAW.cuppedM);
      expect(under).toBeLessThan(SANDWICH.thickM * 0.55);
    }
  });

  it('puts its end in his mouth for every bite, and none of the rest in his face', () => {
    for (const at of BITES) {
      const bite = he.at('eat-sandwich', at);
      expect(bite.thing('sandwich').point(END).distanceTo(bite.mouth)).toBeLessThan(0.025);
      /* A few points of his lips: the loaf kept its size when he got smaller. */
      expect(insideFood(bite)).toBeLessThanOrEqual(8);
    }
  });

  it('has a bite more gone after each, and takes it away to chew', () => {
    BITES.forEach((at, i) => {
      expect(he.at('eat-sandwich', at - 0.05).thing('sandwich').state?.bites).toBe(i);
      const chewing = he.at('eat-sandwich', at + 0.9);
      expect(chewing.thing('sandwich').state?.bites).toBe(i + 1);
      expect(chewing.thing('sandwich').point(END).distanceTo(chewing.mouth)).toBeGreaterThan(0.1);
      expect(insideFood(chewing)).toBe(0);
    });
  });

  it('drops it: out of his paw, down, and flat on the floor at his feet, one bite gone', () => {
    const held = he.at('eat-sandwich-drop', DROPPED - 0.05).thing('sandwich');
    const falling = he.at('eat-sandwich-drop', DROPPED + 0.2).thing('sandwich');
    expect(falling.point([0, 0, 0]).y).toBeLessThan(held.point([0, 0, 0]).y - 0.1);
    const landed = he.at('eat-sandwich-drop', DROPPED + 1.5);
    const food = landed.thing('sandwich');
    expect(food.seen).toBe(true);
    expect(food.state?.bites).toBe(1);
    /* Face down, lying on the floor he stands on, not in it and not over it. */
    expect(upOf(landed).y).toBeLessThan(-0.999);
    const feet = Math.min(...landed.points.map((point) => point.y));
    const low = Math.min(food.point([0, 0, 0]).y, food.point([0, SANDWICH.thickM, 0]).y);
    expect(low - feet).toBeGreaterThan(-0.01);
    expect(low - feet).toBeLessThan(0.03);
    /* Where he can look at it: in front of him, within a step. */
    const away = food.point([0, 0, 0]).sub(landed.joint('mixamorigHips'));
    expect(Math.hypot(away.x, away.z)).toBeLessThan(0.8);
    /* And it stays there. */
    const later = he.at('eat-sandwich-drop', DROPPED + 4).thing('sandwich');
    expect(later.point([0, 0, 0]).y).toBeCloseTo(food.point([0, 0, 0]).y, 3);
  });
});
