/**
 * Paws a player leads (`ledPaws.ts`), on all twenty bodies at a worktop as
 * high as each one's own easy reach, his work a hand's width past his
 * belly: the edge lands where it was sent, the arm that takes it there is
 * one an arm could be, and the paw keeping the food still lies on it with
 * its fingertips tucked.
 */

import { Group, Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CHARACTERS, HELD_TOOLS, type HeldThing } from '@roomate/content';
import { loadPerformer, type Moment } from './handheld.testkit.ts';
import type { LedPaw, LedReport } from './ledPaws.ts';

const CAST = CHARACTERS.filter((c): c is typeof c & { model: string } => c.model !== null);

/** A tool with its working end `ahead`, its underside as near straight down as that leaves it. */
function pointing(ahead: readonly [number, number, number]): Quaternion {
  const y = new Vector3(...ahead).normalize();
  const z = new Vector3(0, -1, 0).addScaledVector(y, y.y).normalize();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z),
  );
}

/** How far ahead his belly comes at a height, metres. */
function bellyAt(he: Moment, height: number): number {
  const paws = new Set([...he.paw('Right'), ...he.paw('Left')]);
  return Math.max(
    ...he.points
      .filter((p) => !paws.has(p) && Math.abs(p.x) < 0.1 && Math.abs(p.y - height) < 0.05)
      .map((p) => p.z),
  );
}

const tool = (thing: HeldThing, at: Vector3, turn: Quaternion): LedPaw => ({
  thing,
  at,
  turn,
  shape: new Group(),
});
const workOf = ({ thing, shape }: LedPaw): Vector3 => {
  shape?.updateMatrixWorld(true);
  return new Vector3(...(thing?.work ?? [0, 0, 0])).applyMatrix4(
    shape?.matrixWorld ?? new Matrix4(),
  );
};

/**
 * Degrees his chest hangs back of the plain idle: more than any carriage in
 * the game has it. On the bench the Boss's pan hung behind the worktop and
 * paws hovered over what they steadied, though from the plain idle every
 * arm reached (22 December); he leans to his work now.
 */
const SLOUCH = 8;

/** What each paw asked of him, checked against what an arm can do. */
function sound(
  { led, report }: { led: LedPaw; report: LedReport | null },
  most: { readonly wrist: number; readonly twist: number },
): void {
  expect(report).not.toBeNull();
  if (report === null) return;
  expect(report.wristDegrees).toBeLessThan(most.wrist);
  expect(Math.abs(report.twist)).toBeLessThan(most.twist);
  expect(report.short).toBeLessThan(0.003);
  if (led.thing !== null) expect(workOf(led).distanceTo(led.at)).toBeLessThan(report.short + 0.003);
}

describe('Led paws', () => {
  it.each(CAST)('chop, stir and steady as $id would', async ({ id, model }) => {
    const he = await loadPerformer(model);
    /* A worktop at his own height: where a paw takes a mug from, less how high it holds one. */
    const top = he.at('sip-mug', 0).spots.right.y - 0.15;
    const belly = bellyAt(he.at('idle', 0), top);
    /* The Boss's arms are short for his belly: his knife works this much nearer. */
    /* And the slim ones turn a pan's handle back past their side, or it folds the wrist. */
    const slim = belly < 0.15;
    const near = id === 'boss' ? 0.06 : 0;
    const chop = tool(
      HELD_TOOLS['chef-knife'],
      new Vector3(-0.06, top, belly + 0.07 - near),
      pointing([0.95, 0, 0.3]),
    );
    const steady: LedPaw = {
      thing: null,
      at: new Vector3(0.03, top + 0.03, belly + 0.08),
      turn: pointing([-0.7, 0, 1]),
    };
    const one = he.led({ right: chop, left: steady }, SLOUCH);
    sound({ led: chop, report: one.report('right') }, { wrist: 70, twist: 30 });
    sound({ led: steady, report: one.report('left') }, { wrist: 70, twist: 55 });
    /* It rests on what it steadies: not over it, not in it. */
    const lowest = Math.min(...one.moment.paw('Left').map((p) => p.y));
    expect(Math.abs(lowest - steady.at.y)).toBeLessThan(0.004);

    const stir = tool(
      HELD_TOOLS['wooden-spoon'],
      new Vector3(-0.07, top + 0.02, belly + 0.09 - near),
      pointing([0.3, -1, 0.35]),
    );
    const pan = tool(
      HELD_TOOLS['fry-pan'],
      new Vector3(-0.05, top, belly + (slim ? 0.17 : 0.13)),
      pointing([-1, 0, slim ? 0.58 : 0.1]),
    );
    const two = he.led({ right: stir, left: pan }, SLOUCH);
    sound({ led: stir, report: two.report('right') }, { wrist: 40, twist: 105 });
    sound({ led: pan, report: two.report('left') }, { wrist: 50, twist: 60 });
  });

  it('go to a thing open, then have it, without it hopping', async () => {
    const model = CAST.find(({ id }) => id === 'freeloader')?.model ?? '';
    const he = await loadPerformer(model);
    const top = he.at('sip-mug', 0).spots.right.y - 0.15;
    const belly = bellyAt(he.at('idle', 0), top);
    const chop = tool(
      HELD_TOOLS['chef-knife'],
      new Vector3(-0.06, top, belly + 0.07),
      pointing([0.95, 0, 0.3]),
    );
    const wrist = 'mixamorigRightHand';
    const before = he.led({ right: { ...chop, reaching: true } });
    /* Not his yet: whoever owns it still draws it. */
    expect(chop.shape?.parent ?? null).toBeNull();
    const after = he.led({ right: chop });
    expect(chop.shape?.parent ?? null).not.toBeNull();
    expect(before.moment.joint(wrist).distanceTo(after.moment.joint(wrist))).toBeLessThan(0.001);
    expect(workOf(chop).distanceTo(chop.at)).toBeLessThan(0.003);
    expect((chop.shape?.quaternion ?? new Quaternion()).angleTo(chop.turn)).toBeLessThan(0.01);
    /* Let go: gone from his paw, and his arms his own again. */
    const idle = he.at('idle', 0).joint(wrist);
    const free = he.led({});
    expect(chop.shape?.parent ?? null).toBeNull();
    expect(free.moment.joint(wrist).distanceTo(idle)).toBeLessThan(0.005);
  });
});
