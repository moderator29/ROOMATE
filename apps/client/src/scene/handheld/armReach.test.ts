/**
 * The arm that brings a thing to his mouth, on all twenty bodies at the
 * highest tip of a drink: the founder's strip showed a forearm like a hose
 * and a sleeve pulled up into a flap (22 December).
 */

import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { ARM, CHARACTERS } from '@roomate/content';
import { gulpNow } from './driver.ts';
import { loadPerformer, type Moment, type Performer } from './handheld.testkit.ts';

const DEG = 180 / Math.PI;
const CLIP = 'drink-bottle-greedy';
/** The rim at his lips: level, half over, all the way over. */
const DRINKING = [3.8, 4.9, 6] as const;

interface ArmRead {
  /** Degrees between his forearm and his paw. */
  readonly wrist: number;
  /** Degrees the paw is turned about the forearm past where the forearm is. */
  readonly twist: number;
  /** Metres the elbow is out to his right of the shoulder. */
  readonly out: number;
}

function armOf(moment: Moment): ArmRead {
  const [shoulder, elbow, wrist] = ['Arm', 'ForeArm', 'Hand'].map((bone) =>
    moment.joint(`mixamorigRight${bone}`),
  ) as [Vector3, Vector3, Vector3];
  const fore = moment.jointTurn('mixamorigRightForeArm').invert();
  const along = wrist.clone().sub(elbow).normalize().applyQuaternion(fore);
  const past = fore.multiply(moment.jointTurn('mixamorigRightHand'));
  const about = new Vector3(past.x, past.y, past.z).dot(along);
  const turned = Math.abs(2 * Math.atan2(about, past.w) * DEG);
  return {
    wrist: new Vector3(0, 1, 0).applyQuaternion(past).angleTo(along) * DEG,
    twist: Math.min(turned, 360 - turned),
    out: shoulder.x - elbow.x,
  };
}

/** The most any edge of his skin or clothes by the right arm is pulled out past its length at rest. */
function pulled(he: Performer, rest: Moment, now: Moment): number {
  const arm = ['Arm', 'ForeArm', 'Hand'].map((bone) => rest.joint(`mixamorigRight${bone}`));
  const near = (point: Vector3): boolean => arm.some((at) => at.distanceTo(point) < 0.12);
  let most = 0;
  for (let i = 0; i < he.triangles.length; i += 3) {
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ] as const) {
      const [p, q] = [he.triangles[i + a] ?? 0, he.triangles[i + b] ?? 0];
      const [p0, q0, p1, q1] = [rest.points[p], rest.points[q], now.points[p], now.points[q]];
      if (!p0 || !q0 || !p1 || !q1 || !near(p0)) continue;
      most = Math.max(most, p1.distanceTo(q1) - p0.distanceTo(q0));
    }
  }
  return most;
}

const CAST = CHARACTERS.filter((c): c is typeof c & { model: string } => c.model !== null);

describe('An arm that reaches his face', () => {
  it('covers the whole cast', () => {
    expect(CAST).toHaveLength(20);
  });

  it.each(CAST)('is an arm and not a hose: $id', async ({ model }) => {
    const he = await loadPerformer(model);
    const rest = he.at('idle', 0);
    const lines = DRINKING.map((seconds) => {
      const now = he.at(CLIP, seconds);
      return { ...armOf(now), pull: pulled(he, rest, now) };
    });
    for (const { wrist, twist, out, pull } of lines) {
      expect(wrist).toBeLessThan(60);
      expect(twist).toBeLessThan(ARM.easyTwist);
      expect(out).toBeGreaterThan(0.02);
      /* 28 cm before the armpits were eased; what is left is stretch along the sleeve. */
      expect(pull).toBeLessThan(0.145);
    }
  });
});

describe('A swallow', () => {
  it('comes as the level falls, and not between', () => {
    expect(gulpNow(CLIP, 4.05)).toBeGreaterThan(0.95);
    expect(gulpNow(CLIP, 3.8)).toBe(0);
    expect(gulpNow('idle', 4.05)).toBe(0);
  });
});
