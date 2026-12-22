import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CHARACTERS, COOK_BODIES, COOK_STANCE } from '@roomate/content';
import { cookStance, onCook, stoolHop } from '@roomate/sim';
import { loadBody } from '../../scene/clips/posedBody.testkit.ts';
import { knifeWrist, spoonEnd, spoonWrist } from './cookHands.ts';
import { KITCHEN } from './look.ts';

/** Today's homes, new kitchens, and one nobody has built. */
const WORKTOPS = [0.6, 0.94, 0.75];

describe('every raccoon can cook at any worktop', () => {
  it.each(CHARACTERS.map((one) => one.id))('%s reaches the knife and the whole pan', (id) => {
    const body = COOK_BODIES[id];
    for (const top of WORKTOPS) {
      const stance = cookStance(body, top, KITCHEN.near);
      const shoulder = (x: number) => {
        const at = onCook(stance, { x, y: body.shoulderY, z: body.shoulderZ });
        return new Vector3(at.x, at.y, at.z);
      };
      const right = shoulder(body.rightX);
      const left = shoulder(body.leftX);
      const wrist = new Vector3();
      for (const down of [0, 1]) {
        knifeWrist(wrist, top, stance.wristZ, down, true);
        expect(right.distanceTo(wrist), `knife at ${String(top)}`).toBeLessThanOrEqual(body.arm);
      }
      const end = new Vector3();
      for (let i = 0; i <= 8; i += 1) {
        const round = (i / 8) * Math.PI * 2;
        const far = i === 8 ? 0 : 88;
        spoonEnd(end, top, { x: Math.cos(round) * far, y: Math.sin(round) * far }, 0);
        spoonWrist(wrist, top, stance.wristZ, end);
        expect(left.distanceTo(wrist), `spoon at ${String(top)}`).toBeLessThanOrEqual(body.arm);
        expect(wrist.z - KITCHEN.near).toBeLessThanOrEqual(0.08);
      }
    }
  });

  it('stands with his belly at the edge, on a stool only as high as he needs', () => {
    for (const body of Object.values(COOK_BODIES)) {
      for (const top of WORKTOPS) {
        const stance = cookStance(body, top, KITCHEN.near);
        const gap = KITCHEN.near - (stance.z + body.belly);
        expect(gap).toBeGreaterThanOrEqual(0);
        expect(gap).toBeLessThanOrEqual(0.01);
        expect(stance.liftM).toBeCloseTo(
          Math.max(0, top - body.shoulderY + COOK_STANCE.easyUnderShoulder),
          6,
        );
      }
    }
    expect(cookStance(COOK_BODIES.landlord, 0.5, 0).liftM).toBe(0);
  });

  it('hops from the floor to the stool, over it and down onto it', () => {
    expect(stoolHop(0.4, 0)).toEqual({ feet: 0, tall: 1 });
    expect(stoolHop(0.4, 1)).toEqual({ feet: 0.4, tall: 1 });
    const way = Array.from({ length: 101 }, (_, i) => stoolHop(0.4, i / 100));
    expect(Math.max(...way.map((one) => one.feet))).toBeGreaterThan(0.42);
    way.slice(1).forEach((one, i) => {
      expect(Math.abs(one.feet - (way[i]?.feet ?? 0))).toBeLessThan(0.05);
      expect(Math.abs(one.tall - (way[i]?.tall ?? 1))).toBeLessThan(0.03);
    });
    /* Nothing to stand on: he stays where he is. */
    expect(stoolHop(0, 0.5)).toEqual({ feet: 0, tall: 1 });
  });
});

describe('the table of bodies', () => {
  it('is the shipped bodies', async () => {
    for (const { id } of CHARACTERS) {
      const posed = (await loadBody(`/assets/raccoon/${id}.glb`)).pose('idle', 0);
      const joint = (name: string): Vector3 => {
        const at = posed.joint(`mixamorig${name}`);
        if (at === undefined) throw new Error(`${id} has no ${name}`);
        return new Vector3().setFromMatrixPosition(at);
      };
      const shoulder = joint('LeftArm');
      const elbow = joint('LeftForeArm');
      const arm = shoulder.distanceTo(elbow) + elbow.distanceTo(joint('LeftHand'));
      const belly = posed.points.reduce(
        (most, p) => (p.y > 0.4 && p.y < 0.6 && Math.abs(p.x) < 0.15 ? Math.max(most, p.z) : most),
        -1,
      );
      const body = COOK_BODIES[id];
      expect(shoulder.y, `${id} shoulder`).toBeCloseTo(body.shoulderY, 1.8);
      expect(shoulder.z, `${id} shoulder`).toBeCloseTo(body.shoulderZ, 1.8);
      expect(arm, `${id} arm`).toBeCloseTo(body.arm, 1.8);
      expect(belly, `${id} belly`).toBeCloseTo(body.belly, 1.8);
    }
  }, 120_000);
});
