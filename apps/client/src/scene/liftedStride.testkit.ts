/**
 * How far the dark floor inside a collar stands out through the cloth round
 * it while its wearer moves: the game's own clip, on his own bones.
 */

import { Matrix4, Ray, Vector3 } from 'three';
import type { LoadedBody } from './clips/posedBody.testkit.ts';
import { capsOf, withoutCaps } from './liftedFit.ts';
import { dress } from '../../../../tools/garments/lib/dress.ts';
import type { Body } from '../../../../tools/garments/lib/skin.ts';

/** Sleeves swing past the collar and hide nothing of it from behind. */
const SLEEVE = /Arm$|Hand/;

/** The triangles, as corners in threes, that `keep` says yes to. */
function threes(index: ArrayLike<number>, keep: (corners: number[]) => boolean): number[][] {
  const out: number[][] = [];
  for (let t = 0; t < index.length; t += 3) {
    const corners = [index[t] ?? 0, index[t + 1] ?? 0, index[t + 2] ?? 0];
    if (keep(corners)) out.push(corners);
  }
  return out;
}

/** For each moment, the furthest a corner of the floor is outside the cloth, in metres (never under 0). */
export function floorOut(
  suit: Body,
  wearer: Body,
  name: string,
  posed: LoadedBody,
  clip: string,
  moments: readonly number[],
): number[] {
  const { cloth } = dress(suit, wearer, name);
  const weightOf = (v: number, joint: RegExp): number => {
    let sum = 0;
    for (let k = 0; k < 4; k += 1)
      if (joint.test(suit.joints[cloth.skinIndex[v * 4 + k] ?? 0] ?? ''))
        sum += cloth.skinWeight[v * 4 + k] ?? 0;
    return sum;
  };
  const caps = new Set(capsOf(cloth.index, cloth.uv));
  const centre = [...caps].find(
    (v) => weightOf(v, /^Spine2$/) > 0.99 && Math.abs(cloth.position[v * 3] ?? 1) < 0.01,
  );
  if (centre === undefined) throw new Error('No floor in this collar.');
  const fan = threes(cloth.index, (corners) => corners.includes(centre));
  const rim = [...new Set(fan.flat())].filter((v) => v !== centre);
  const shell = threes(
    withoutCaps(cloth.index, cloth.uv),
    (corners) => !corners.some((v) => weightOf(v, SLEEVE) > 0.5),
  );

  return moments.map((seconds) => {
    const pose = posed.pose(clip, seconds);
    const moved = suit.joints.map((joint) => {
      const at = pose.joint(`mixamorig${joint}`);
      const bind = wearer.joints.indexOf(joint);
      if (at === undefined || bind < 0) return new Matrix4();
      return at.multiply(new Matrix4().fromArray(Array.from(wearer.inverseBind), bind * 16));
    });
    const place = (v: number): Vector3 => {
      const from = new Vector3(
        cloth.position[v * 3] ?? 0,
        cloth.position[v * 3 + 1] ?? 0,
        cloth.position[v * 3 + 2] ?? 0,
      );
      const to = new Vector3();
      for (let k = 0; k < 4; k += 1) {
        const matrix = moved[cloth.skinIndex[v * 4 + k] ?? 0];
        const weight = cloth.skinWeight[v * 4 + k] ?? 0;
        if (matrix !== undefined && weight > 0)
          to.addScaledVector(from.clone().applyMatrix4(matrix), weight);
      }
      return to;
    };
    const at = new Map<number, Vector3>();
    const placed = (v: number): Vector3 => {
      const known = at.get(v) ?? place(v);
      at.set(v, known);
      return known;
    };
    const middle = placed(centre);
    const hit = new Vector3();
    return Math.max(
      0,
      ...rim.map((v) => {
        const far = placed(v).distanceTo(middle);
        const ray = new Ray(middle, placed(v).clone().sub(middle).normalize());
        let cover = 0;
        for (const [a = 0, b = 0, c = 0] of shell)
          if (ray.intersectTriangle(placed(a), placed(b), placed(c), false, hit) !== null)
            cover = Math.max(cover, hit.distanceTo(middle));
        /* No cloth that way at all is the open throat, not a floor coming through. */
        return cover === 0 ? 0 : far - cover;
      }),
    );
  });
}
