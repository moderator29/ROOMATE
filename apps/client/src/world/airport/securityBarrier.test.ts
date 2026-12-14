import { describe, expect, it } from 'vitest';
import { AIRPORT_PASS_GATE_ID, RIVERSIDE_INTL } from '@roomate/content';
import {
  buildObstacles,
  stepMovement,
  type MoverState,
  type Obstacles,
  type Ticket,
} from '@roomate/sim';
import { SECURITY_LINE, securityHolds } from './securityBarrier.ts';

const gate = RIVERSIDE_INTL.objects.find((o) => o.id === AIRPORT_PASS_GATE_ID);
if (gate === undefined) throw new Error('the terminal should have pass gates');
const LANDSIDE = gate.x - 1;
const AIRSIDE = gate.x + 1;

function ticket(cleared: boolean, departsAt: number): Ticket {
  return {
    code: 'TEST01',
    flightId: 'test',
    label: 'Test 1',
    toName: 'Somewhere',
    cabin: 'economy',
    seat: '1A',
    gate: '2',
    group: 1,
    departsAt,
    boardsAt: departsAt - 30,
    holdBag: false,
    lines: [],
    paidMinor: 0,
    cleared,
    bagDropped: false,
    boarded: false,
  };
}

/** Walks east through the middle of the gap for five seconds and says where the raccoon ends up. */
function walkThrough(obstacles: Obstacles): number {
  let state: MoverState = { x: LANDSIDE, z: gate?.z ?? 0, facing: Math.PI / 2, speed: 0 };
  for (let i = 0; i < 300; i += 1)
    state = stepMovement(state, { x: 1, z: 0, run: false }, 1 / 60, obstacles);
  return state.x;
}

describe('the security line', () => {
  it('stops a walking raccoon at the gates, and lets one through once open', () => {
    const open = buildObstacles(RIVERSIDE_INTL);
    const closed: Obstacles =
      SECURITY_LINE === null ? open : { ...open, boxes: [...open.boxes, SECURITY_LINE] };
    expect(walkThrough(closed)).toBeLessThan(gate.x);
    expect(walkThrough(open)).toBeGreaterThan(gate.x);
  });

  it('spans the gap the pass gates fill', () => {
    expect(SECURITY_LINE).not.toBeNull();
    expect(SECURITY_LINE?.minZ).toBeCloseTo(gate.z - gate.width / 2);
    expect(SECURITY_LINE?.maxZ).toBeCloseTo(gate.z + gate.width / 2);
  });
  it('holds back a raccoon with no pass, or one not yet scanned', () => {
    expect(securityHolds(LANDSIDE, null, 600)).toBe(true);
    expect(securityHolds(LANDSIDE, ticket(false, 700), 600)).toBe(true);
  });
  it('opens for a scanned pass on a flight that has not left', () => {
    expect(securityHolds(LANDSIDE, ticket(true, 700), 600)).toBe(false);
  });
  it('closes again once the flight has left', () => {
    expect(securityHolds(LANDSIDE, ticket(true, 700), 700)).toBe(true);
  });
  it('never traps anyone already airside', () => {
    expect(securityHolds(AIRSIDE, null, 600)).toBe(false);
  });
});
