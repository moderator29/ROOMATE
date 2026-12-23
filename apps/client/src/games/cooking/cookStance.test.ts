import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import {
  CHARACTERS,
  COOK_BODIES,
  COOK_STANCE,
  standClipFor,
  type HeldThing,
} from '@roomate/content';
import { cookStance, stoolHop } from '@roomate/sim';
import { loadBody } from '../../scene/clips/posedBody.testkit.ts';
import { loadPerformer } from '../../scene/handheld/handheld.testkit.ts';
import type { LedReport } from '../../scene/handheld/ledPaws.ts';
import { knifeHold, newHold, panHold, spoonHold, steadyHold, type PawHold } from './cookHands.ts';
import { COOK_TOOLS } from './cookTools.ts';
import { KITCHEN } from './look.ts';

/** Today's homes and new kitchens. */
const WORKTOPS = [0.6, 0.94];

/** What his wrist is asked for, and how it went: metres short, degrees of bend. */
type Asked = (hold: (out: PawHold) => void, thing: HeldThing | null) => LedReport;

describe('every raccoon can cook at any worktop', () => {
  it.each(CHARACTERS.map((one) => one.id))(
    '%s chops, steadies, stirs the whole pan and lifts it',
    async (id) => {
      const he = await loadPerformer(`/assets/raccoon/${id}.glb`);
      for (const top of WORKTOPS) {
        const stance = cookStance(COOK_BODIES[id], top, KITCHEN.near);
        const by =
          (paw: 'left' | 'right'): Asked =>
          (hold, thing) => {
            const led = newHold();
            hold(led);
            led.at.sub(new Vector3(stance.x, stance.liftM, stance.z));
            const report = he.led({ [paw]: { thing, ...led } }, 0, standClipFor(id)).report(paw);
            if (report === null) throw new Error('nothing was led');
            return report;
          };
        const [left, right] = [by('left'), by('right')];
        for (const down of [0, 1]) {
          const chop = right((out) => {
            knifeHold(out, top, stance.knifeZ, down, true);
          }, COOK_TOOLS.knife);
          expect(chop.short, `knife at ${String(top)}`).toBeLessThan(0.02);
          expect(chop.wristDegrees, `knife at ${String(top)}`).toBeLessThan(70);
        }
        const still = left((out) => {
          steadyHold(out, top, stance.knifeZ, KITCHEN.food * 2, 0);
        }, null);
        expect(still.short, `steady at ${String(top)}`).toBeLessThan(0.022);
        expect(still.wristDegrees, `steady at ${String(top)}`).toBeLessThan(70);
        for (let i = 0; i <= 8; i += 1) {
          const round = (i / 8) * Math.PI * 2;
          const far = i === 8 ? 0 : 88;
          const stir = left((out) => {
            spoonHold(out, top, { x: Math.cos(round) * far, y: Math.sin(round) * far }, 0);
          }, COOK_TOOLS.spoon);
          expect(stir.short, `spoon ${String(i)} at ${String(top)}`).toBeLessThan(0.056);
          /* The very edge nearest him is the worst of it: half as much anywhere else. */
          expect(stir.wristDegrees, `spoon ${String(i)} at ${String(top)}`).toBeLessThan(
            i === 2 || i === 1 || i === 3 ? 104 : 78,
          );
        }
        const lift = left((out) => {
          panHold(out, top, { x: -0.06, y: 0.11, z: 0.1, turn: 0.42 });
        }, COOK_TOOLS.pan);
        expect(lift.short, `pan at ${String(top)}`).toBeLessThan(0.05);
        expect(lift.wristDegrees, `pan at ${String(top)}`).toBeLessThan(110);
      }
    },
    60_000,
  );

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
      const posed = (await loadBody(`/assets/raccoon/${id}.glb`)).pose(standClipFor(id), 0);
      const joint = (name: string): Vector3 => {
        const at = posed.joint(`mixamorig${name}`);
        if (at === undefined) throw new Error(`${id} has no ${name}`);
        return new Vector3().setFromMatrixPosition(at);
      };
      const shoulder = joint('LeftArm');
      const elbow = joint('LeftForeArm');
      const arm = shoulder.distanceTo(elbow) + elbow.distanceTo(joint('LeftHand'));
      const belly = posed.points.reduce(
        (most, p) =>
          p.y > 0.33 && p.y < 0.5 && Math.abs(p.x) < 0.125 ? Math.max(most, p.z) : most,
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
