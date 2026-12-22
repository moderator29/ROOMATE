/**
 * A pretend ride under a small rig that eases as the real one does: it takes
 * the lens, holds it, and lets go, blended home or not.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { CAMERA } from '@roomate/content';
import { rebased, type Orbit } from '../../input/orbitGesture.ts';
import { registerRideLens, RideStage, type RideAsk, type RideShot } from './rideLens.ts';

const STEP = 1 / 60;
const DEG = Math.PI / 180;
let off: (() => void) | null = null;
const take = (lens: (ask: RideAsk) => RideShot | null): void => {
  off = registerRideLens(lens);
};
afterEach(() => {
  off?.();
  off = null;
});

/** Six metres behind him and two up, turned by the player's drag, as he goes along +X. */
function rig(pace = 0) {
  const camera = new PerspectiveCamera(50, 0.46);
  const stage = new RideStage();
  const orbit: Orbit = { yaw: 0, tilt: 0, movedAt: 0 };
  const him = new Vector3();
  const look = new Vector3();
  let now = 10_000;
  camera.position.set(0, 2, 6);
  return {
    camera,
    stage,
    orbit,
    look,
    him,
    now: () => now,
    frame: (open = true) => {
      now += STEP * 1000;
      him.x += pace * STEP;
      stage.begin(camera);
      const yaw = stage.turn(orbit, STEP).yaw * DEG;
      camera.fov = 50 + stage.widened(STEP);
      const ease = 1 - Math.exp((-STEP * 1000) / CAMERA.smoothingMs);
      look.lerp(him, ease);
      camera.position.lerp(
        new Vector3(look.x + Math.sin(yaw) * 6, 2, look.z + Math.cos(yaw) * 6),
        ease,
      );
      camera.lookAt(look);
      stage.finish(camera, look, orbit, 0.46, STEP, now, open);
      return camera.position.clone();
    },
  };
}

const CHASE: RideShot = {
  position: { x: 0, y: 5, z: 12 },
  look: { x: 0, y: 1, z: 0 },
  fov: 70,
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const between = (a: RideShot, b: RideShot, t: number): RideShot => ({
  position: {
    x: mix(a.position.x, b.position.x, t),
    y: mix(a.position.y, b.position.y, t),
    z: mix(a.position.z, b.position.z, t),
  },
  look: {
    x: mix(a.look.x, b.look.x, t),
    y: mix(a.look.y, b.look.y, t),
    z: mix(a.look.z, b.look.z, t),
  },
  fov: mix(a.fov, b.fov, t),
});

describe('a ride with a lens of its own', () => {
  it('is shown exactly what it gives, and the rig comes back when it stops giving', () => {
    const plain = rig(4);
    const r = rig(4);
    let giving = true;
    take(() => (giving ? CHASE : null));
    for (let i = 0; i < 120; i += 1) {
      off?.();
      plain.frame();
      take(() => (giving ? CHASE : null));
      r.frame();
      expect(r.camera.position.toArray()).toEqual([0, 5, 12]);
      expect(r.camera.fov).toBe(70);
    }
    giving = false;
    for (let i = 0; i < 120; i += 1) {
      plain.frame();
      r.frame();
    }
    expect(r.stage.held).toBe(false);
    expect(r.camera.position.distanceTo(plain.camera.position)).toBeLessThan(0.01);
    expect(r.camera.fov).toBeCloseTo(50, 1);
  });

  it('is told where the rig would be, blends from it and home to it, and nothing jumps', () => {
    const r = rig(4);
    for (let i = 0; i < 60; i += 1) r.frame();
    let t = 0;
    let to = 1;
    take((ask) => {
      t = Math.min(1, Math.max(0, t + (to === 1 ? 1 : -1) * (ask.seconds / 0.7)));
      if (to === 0 && t === 0) return null;
      const chase = {
        ...CHASE,
        position: { ...CHASE.position, x: r.him.x },
        look: { ...CHASE.look, x: r.him.x },
      };
      return between(ask.mine, chase, t);
    });
    let was = r.camera.position.clone();
    let wasFov = r.camera.fov;
    let furthest = 0;
    let widest = 0;
    for (let i = 0; i < 400; i += 1) {
      if (i === 200) to = 0;
      const at = r.frame();
      furthest = Math.max(furthest, at.distanceTo(was));
      widest = Math.max(widest, Math.abs(r.camera.fov - wasFov));
      was = at;
      wasFov = r.camera.fov;
    }
    /* The blend itself is 6.7 m in 0.7 s, and he moves at 4 m a second: a third of a metre a frame is a jump. */
    expect(furthest).toBeLessThan(0.3);
    expect(widest).toBeLessThan(0.6);
    expect(r.stage.held).toBe(false);
  });

  it('that lets go without blending leaves the rig to ease home from the lens it left', () => {
    const r = rig();
    take(() => CHASE);
    for (let i = 0; i < 60; i += 1) r.frame();
    off?.();
    let was = new Vector3(0, 5, 12);
    let fov = 70;
    for (let i = 0; i < 90; i += 1) {
      const at = r.frame();
      expect(at.distanceTo(was)).toBeLessThan(0.85);
      expect(Math.abs(r.camera.fov - fov)).toBeLessThan(2.6);
      was = at;
      fov = r.camera.fov;
    }
    expect(was.distanceTo(new Vector3(0, 2, 6))).toBeLessThan(0.01);
  });

  it('is asked nothing behind a loading card or while the game is paused, and keeps the lens', () => {
    const r = rig();
    let asked = 0;
    take(() => {
      asked += 1;
      return CHASE;
    });
    r.frame(false);
    expect(asked).toBe(0);
    expect(r.camera.position.y).toBeLessThan(3);
    r.frame();
    expect(asked).toBe(1);
    for (let i = 0; i < 30; i += 1) r.frame(false);
    expect(asked).toBe(1);
    expect(r.camera.position.toArray()).toEqual([0, 5, 12]);
  });

  it('gets the drag as he left it, and the rig neither turns by it nor eases it away', () => {
    const r = rig();
    const seen: RideAsk[] = [];
    let mine = new Vector3();
    take((ask) => {
      seen.push(ask);
      mine = new Vector3(ask.mine.position.x, ask.mine.position.y, ask.mine.position.z);
      return CHASE;
    });
    r.frame();
    expect(seen.at(-1)?.drag.secondsSinceMoved).toBe(Infinity);
    r.orbit.yaw = 80;
    r.orbit.tilt = 6;
    r.orbit.held = true;
    r.orbit.movedAt = r.now();
    for (let i = 0; i < 60; i += 1) r.frame();
    const held = seen.at(-1)?.drag;
    expect(held).toMatchObject({ yaw: 80, tilt: 6, fingerDown: true });
    expect(held?.secondsSinceMoved).toBeCloseTo(1, 2);
    r.orbit.held = false;
    r.frame();
    expect(seen.at(-1)?.drag.fingerDown).toBe(false);
    /* Its own view never left the line behind him. */
    expect(Math.abs(mine.x)).toBeLessThan(0.001);
    expect(r.camera.position.toArray()).toEqual([0, 5, 12]);
    off?.();
    r.frame();
    expect(r.orbit).toMatchObject({ yaw: 0, tilt: 0 });
    for (let i = 0; i < 120; i += 1) r.frame();
    expect(Math.abs(r.camera.position.x)).toBeLessThan(0.001);
  });

  it('that takes over a view he had turned is blended from that view, not from a jump to straight', () => {
    const r = rig();
    r.orbit.yaw = 90;
    r.orbit.movedAt = 1;
    for (let i = 0; i < 120; i += 1) r.frame();
    const turned = r.camera.position.clone();
    const mine: Vector3[] = [];
    take((ask) => {
      mine.push(new Vector3(ask.mine.position.x, ask.mine.position.y, ask.mine.position.z));
      return CHASE;
    });
    let was = turned;
    for (let i = 0; i < 300; i += 1) {
      r.frame();
      const at = mine.at(-1) ?? was;
      expect(at.distanceTo(was)).toBeLessThan(0.2);
      was = at;
    }
    expect(Math.abs(was.x)).toBeLessThan(0.3);
  });
});

describe('a finger still down when the turn is put back to none', () => {
  it('goes on turning from none and does not throw the old turn back in', () => {
    const start = { x: 0, y: 0, yaw: 0, tilt: 0 };
    const now = { yaw: 0, tilt: 0 };
    const next = rebased(start, { yaw: 75, tilt: 4 }, now, { x: 210, y: 30 });
    expect(next).toEqual({ x: 210, y: 30, yaw: 0, tilt: 0 });
    /* Nothing written behind it: the drag is measured from where it began. */
    expect(rebased(start, { yaw: 75, tilt: 4 }, { yaw: 75, tilt: 4 }, { x: 210, y: 30 })).toEqual(
      start,
    );
  });
});
