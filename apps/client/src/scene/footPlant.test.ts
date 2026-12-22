import { describe, expect, it } from 'vitest';
import { Object3D, Vector3 } from 'three';
import { createFoot, reachFoot, stepFoot, type FootAim, type StepWindow } from './footPlant.ts';

const WINDOWS: readonly StepWindow[] = [[0.2, 0.5]];
const aim = (): FootAim => ({ x: 0, z: 0, lift: 0 });

/** A body walking 1 m along x as `at` goes from 0 to 1, the foot hanging 0.1 to its side. */
const under = (at: number): { x: number; z: number } => ({ x: at, z: 0.1 });

describe('a foot that is planted or stepping', () => {
  it('does not move along the floor while it is down, and travels its metres in the air', () => {
    const foot = createFoot();
    let slid = 0;
    let last = stepFoot(foot, WINDOWS, 0, 0, under(0), aim());
    let lastAt = 0;
    for (let i = 1; i <= 100; i++) {
      const at = i / 100;
      const next = stepFoot(foot, WINDOWS, at, lastAt, under(at), aim());
      if (next.lift === 0 && last.lift === 0) slid += Math.hypot(next.x - last.x, next.z - last.z);
      last = next;
      lastAt = at;
    }
    /* It landed under the body as it was at the end of its step, and stayed. */
    expect(last.x).toBeCloseTo(0.5, 1);
    expect(slid).toBeLessThan(0.02);
  });

  it('runs backwards the same way', () => {
    const foot = createFoot();
    let lastAt = 1;
    let last = stepFoot(foot, WINDOWS, 1, 1, under(1), aim());
    for (let i = 99; i >= 0; i--) {
      const at = i / 100;
      last = stepFoot(foot, WINDOWS, at, lastAt, under(at), aim());
      lastAt = at;
    }
    expect(last.x).toBeCloseTo(0.2, 1);
    expect(last.lift).toBe(0);
  });

  it('lands where it would have when one long frame swallows the whole step', () => {
    const foot = createFoot();
    stepFoot(foot, WINDOWS, 0, 0, under(0), aim());
    const landed = stepFoot(foot, WINDOWS, 0.9, 0, under(0.9), aim());
    expect(landed.x).toBeCloseTo(0.9, 5);
    expect(landed.lift).toBe(0);
  });
});

describe('a leg bent to put its ankle on a point', () => {
  const leg = (): { thigh: Object3D; shin: Object3D; foot: Object3D } => {
    const root = new Object3D();
    const thigh = new Object3D();
    const shin = new Object3D();
    const foot = new Object3D();
    root.add(thigh);
    thigh.add(shin);
    shin.add(foot);
    thigh.position.set(0, 0.4, 0);
    shin.position.set(0, -0.2, 0);
    foot.position.set(0, -0.2, 0);
    root.updateWorldMatrix(true, true);
    return { thigh, shin, foot };
  };
  const ahead = new Vector3(0, 0, 1);

  it('reaches a point within its length, knee forward', () => {
    const { thigh, shin, foot } = leg();
    const target = new Vector3(0.12, 0.1, 0.05);
    reachFoot(thigh, shin, foot, target, ahead);
    expect(foot.getWorldPosition(new Vector3()).distanceTo(target)).toBeLessThan(1e-3);
    expect(shin.getWorldPosition(new Vector3()).z).toBeGreaterThan(0.05);
  });

  it('comes nearer every time under a build scaled unevenly, whichever way he is turned', () => {
    for (const turned of [0, 0.7, 1.9, 3]) {
      const { thigh, shin, foot } = leg();
      const hips = thigh.parent;
      if (hips === null) throw new Error('no hips');
      const build = new Object3D();
      build.scale.set(1.25, 0.9, 1.1);
      build.add(hips);
      hips.rotation.set(0.2, turned, 0.3);
      build.updateWorldMatrix(true, true);
      const target = thigh.getWorldPosition(new Vector3()).add(new Vector3(0.14, -0.26, 0.1));
      for (let i = 0; i < 6; i += 1) reachFoot(thigh, shin, foot, target, ahead);
      expect(
        foot.getWorldPosition(new Vector3()).distanceTo(target),
        `turned ${String(turned)}`,
      ).toBeLessThan(1e-3);
    }
  });

  it('reaches straight for a point further than it is long', () => {
    const { thigh, shin, foot } = leg();
    reachFoot(thigh, shin, foot, new Vector3(1, 0.4, 0), ahead);
    const ankle = foot.getWorldPosition(new Vector3());
    expect(ankle.x).toBeGreaterThan(0.39);
    expect(Math.abs(ankle.y - 0.4)).toBeLessThan(0.03);
  });
});
