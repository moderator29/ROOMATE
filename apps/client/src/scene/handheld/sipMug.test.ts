/**
 * The mug of tea, measured on real bodies the way the bottle is
 * (`drinkBottle.test.ts`): upright and steaming until he tips it, the paw
 * on it and not through its wall, held clear of him while he blows, its
 * rim's edge at his lips for each sip, lower after; and the scald: at his
 * lips unblown, then flung clear with tea over the rim.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { Vector3 } from 'three';
import { CHARACTERS, HANDHELD_CUES, HANDHELD_PROPS } from '@roomate/content';
import { aroundThing, loadPerformer, type Moment, type Performer } from './handheld.testkit.ts';

const BUILDS = ['boss', 'billpayer', 'landlord', 'bosslady', 'cook'] as const;
const CAST = CHARACTERS.filter(
  (c): c is typeof c & { model: string } =>
    c.model !== null && (BUILDS as readonly string[]).includes(c.id),
);

const MUG = HANDHELD_PROPS.mug;
const [WIDE, TALL] = MUG.size;
const RADIUS = WIDE / 2;
const LIP = MUG.mouth?.point ?? [0, TALL, 0];
const cue = HANDHELD_CUES['sip-mug']?.props[0];
const TAKE = cue?.take ?? 0;
const RELEASE = cue?.release ?? 0;

function upOf(moment: Moment): Vector3 {
  const mug = moment.thing('mug');
  return mug
    .point([0, TALL, 0])
    .sub(mug.point([0, 0, 0]))
    .normalize();
}

/** The nearest the right paw's skin comes to the mug's axis, down its side. */
function pawToAxis(moment: Moment): number {
  const mug = moment.thing('mug');
  return Math.min(
    ...moment.paw('Right').map((point) => {
      const { up, out } = aroundThing(mug, point);
      return up > 0.008 && up < TALL - 0.008 ? out : Number.POSITIVE_INFINITY;
    }),
  );
}

/** How much of him that is not that paw is inside the mug. */
function insideMug(moment: Moment): number {
  const mug = moment.thing('mug');
  const paw = new Set(moment.paw('Right'));
  return moment.points.filter((point) => {
    if (paw.has(point)) return false;
    const { up, out } = aroundThing(mug, point);
    return up > 0.005 && up < TALL && out < RADIUS * 0.75;
  }).length;
}

describe.each(CAST)('$id drinks a mug of tea', ({ model }) => {
  let he: Performer;
  beforeAll(async () => {
    he = await loadPerformer(model);
  }, 120_000);

  it('finds it standing, full and steaming, and does not jolt it taking or leaving it', () => {
    const before = he.at('sip-mug', 0.3);
    expect(before.thing('mug').seen).toBe(true);
    expect(upOf(before).y).toBeGreaterThan(0.999);
    expect(before.thing('mug').state?.level).toBe(1);
    expect(before.thing('mug').state?.smoke).toBeGreaterThan(0.9);
    for (const at of [TAKE, RELEASE]) {
      const a = he.at('sip-mug', at - 0.02).thing('mug');
      const b = he.at('sip-mug', at + 0.02).thing('mug');
      expect(a.point([0, 0, 0]).distanceTo(b.point([0, 0, 0]))).toBeLessThan(0.012);
    }
  });

  it('has the paw on its side: touching, and not through the wall into the tea', () => {
    for (const at of [TAKE + 0.05, 3.1, 5.5, 8.0, RELEASE - 0.05]) {
      const near = pawToAxis(he.at('sip-mug', at));
      expect(near).toBeLessThan(RADIUS + 0.004);
      expect(near, `at ${at}`).toBeGreaterThan(RADIUS - 0.022);
    }
  });

  it('holds it level and clear of him to blow across, and the steam knows', () => {
    for (const at of [2.8, 3.1, 4.05]) {
      const blow = he.at('sip-mug', at);
      expect(upOf(blow).y).toBeGreaterThan(0.98);
      expect(insideMug(blow)).toBeLessThanOrEqual(2);
      const far = blow.thing('mug').point(LIP).distanceTo(blow.mouth);
      expect(far).toBeGreaterThan(0.05);
      expect(far).toBeLessThan(0.24);
    }
    expect(he.at('sip-mug', 3.0).thing('mug').state?.blow).toBeGreaterThan(0.9);
    expect(he.at('sip-mug', 4.6).thing('mug').state?.blow).toBe(0);
  });

  it("brings the rim's edge to his lips, tipped at him, with his face out of the mug", () => {
    for (const at of [5.5, 8.0]) {
      const sip = he.at('sip-mug', at);
      expect(sip.thing('mug').point(LIP).distanceTo(sip.mouth)).toBeLessThan(0.02);
      const up = upOf(sip);
      /* Tipped toward him but never past level: tea stays in a mug. */
      expect(up.y).toBeGreaterThan(0.3);
      expect(up.y).toBeLessThan(0.9);
      expect(insideMug(sip)).toBeLessThanOrEqual(2);
    }
  });

  it('is lower after each sip, and cooler', () => {
    const at = (seconds: number) => he.at('sip-mug', seconds).thing('mug').state;
    expect(at(6.0)?.level ?? 1).toBeLessThan(at(4.8)?.level ?? 0);
    expect(at(8.4)?.level ?? 1).toBeLessThan(at(6.0)?.level ?? 0);
    expect(at(9.0)?.smoke ?? 1).toBeLessThan(at(1.0)?.smoke ?? 0);
  });

  it('scalds him when he does not blow: at his lips, then flung clear and spilt', () => {
    const sip = he.at('sip-mug-hot', 2.7);
    expect(sip.thing('mug').point(LIP).distanceTo(sip.mouth)).toBeLessThan(0.03);
    const flung = he.at('sip-mug-hot', 3.05);
    expect(flung.thing('mug').point(LIP).distanceTo(flung.mouth)).toBeGreaterThan(0.12);
    expect(flung.thing('mug').state?.splash ?? 9).toBeLessThan(0.3);
    expect(flung.thing('mug').state?.level ?? 1).toBeLessThan(0.9);
    for (const seconds of [3.05, 3.65, 4.25, 6.3, 8.75]) {
      expect(insideMug(he.at('sip-mug-hot', seconds))).toBeLessThanOrEqual(2);
    }
  });
});
