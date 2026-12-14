import { describe, expect, it } from 'vitest';
import { MEND_CROWD } from '@roomate/content';
import { insideObject } from './crowdPlan.ts';
import { escortStep, type EscortPose, type EscortState, type Point } from './escort.ts';

const ROUTE = MEND_CROWD.escort?.routes['bed'] ?? [];
const HOME: EscortPose = { x: 14.72, z: 5.6, facing: 0, speed: 0, busy: true };

function run(player: () => Point | null, seconds: number, from: EscortState, at: EscortPose) {
  let state = from;
  let pose = at;
  const seen: EscortState['phase'][] = [];
  for (let t = 0; t < seconds; t += 1 / 30) {
    const step = escortStep(state, {
      at: pose,
      player: player(),
      route: ROUTE,
      home: HOME,
      pace: 1.05,
      waitBeyond: 2.2,
      dt: 1 / 30,
    });
    state = step.state;
    pose = step.pose;
    if (seen[seen.length - 1] !== state.phase) seen.push(state.phase);
  }
  return { state, pose, seen };
}

describe('a nurse who leads you to the bed', () => {
  const desk = { x: 5.2, z: 9.6 };

  it('fetches a player who waits, then stops a pace short of them and waits for them to follow', () => {
    const done = run(() => desk, 40, { phase: 'rounds', leg: 0 }, HOME);
    expect(done.seen).toContain('fetch');
    expect(done.state.phase).toBe('lead');
    /* The player never moved, so she is standing near them, not off down the route. */
    expect(Math.hypot(done.pose.x - desk.x, done.pose.z - desk.z)).toBeLessThan(2.3);
    expect(done.pose.speed).toBe(0);
  });

  it('leads a player who follows all the way to the bed, and stops beside it', () => {
    let player: Point = desk;
    let state: EscortState = { phase: 'rounds', leg: 0 };
    let pose = HOME;
    for (let t = 0; t < 60; t += 1 / 30) {
      const step = escortStep(state, {
        at: pose,
        player,
        route: ROUTE,
        home: HOME,
        pace: 1.05,
        waitBeyond: 2.2,
        dt: 1 / 30,
      });
      state = step.state;
      pose = step.pose;
      /* The player follows a metre behind. */
      if (state.phase === 'lead' || state.phase === 'arrived') {
        const gap = Math.hypot(pose.x - player.x, pose.z - player.z);
        if (gap > 1) {
          const k = (gap - 1) / gap;
          player = { x: player.x + (pose.x - player.x) * k, z: player.z + (pose.z - player.z) * k };
        }
      }
    }
    expect(state.phase).toBe('arrived');
    const end = ROUTE[ROUTE.length - 1];
    expect(Math.hypot(pose.x - (end?.x ?? 0), pose.z - (end?.z ?? 0))).toBeLessThan(0.1);
  });

  it('goes back to the loop once nobody needs leading', () => {
    const back = run(() => null, 30, { phase: 'arrived', leg: 0 }, { ...HOME, x: 11.3, z: 3.5 });
    expect(back.state.phase).toBe('rounds');
    expect(back.pose.x).toBeCloseTo(HOME.x, 5);
    expect(back.pose.z).toBeCloseTo(HOME.z, 5);
  });
});

describe('the routes an escort knows', () => {
  it('runs every leg clear of the furniture', () => {
    for (const [name, route] of Object.entries(MEND_CROWD.escort?.routes ?? {})) {
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1];
        const b = route[i];
        if (a === undefined || b === undefined) continue;
        for (let k = 0; k <= 20; k++) {
          const x = a.x + ((b.x - a.x) * k) / 20;
          const z = a.z + ((b.z - a.z) * k) / 20;
          for (const o of MEND_CROWD.interior.objects) {
            if (o.solid) expect(insideObject(o, x, z, 0.15), `${name}: ${o.id}`).toBe(false);
          }
        }
      }
    }
  });
});
