import { describe, expect, it } from 'vitest';
import { MOVEMENT, STICK } from '@roomate/content';
import { padCentre, shapePush, StickMachine, STICK_REST } from './stick.ts';

const R = STICK.radiusPx;
const thumb = { id: 7, x: 100, y: 600, kind: 'touch', primary: true } as const;

/** A stick with a thumb down and pushed `dx`, `dy` pixels from where it landed. */
function pushed(dx: number, dy: number): StickMachine {
  const stick = new StickMachine();
  stick.press(thumb);
  stick.move(thumb.id, thumb.x + dx, thumb.y + dy);
  return stick;
}

describe('the push a thumb makes', () => {
  it('is nothing inside the dead zone, in any direction', () => {
    const edge = STICK.deadZone * 0.99;
    for (let step = 0; step < 16; step += 1) {
      const angle = (step / 16) * Math.PI * 2;
      expect(shapePush(Math.cos(angle) * edge, Math.sin(angle) * edge)).toBe(STICK_REST);
    }
  });

  it('starts from a crawl just outside the dead zone, not from a jump', () => {
    const push = shapePush(STICK.deadZone + 0.02, 0);
    expect(push.x).toBeGreaterThan(0);
    expect(push.x).toBeLessThan(0.05);
  });

  it('reaches full tilt before the end of the travel and never passes it', () => {
    expect(Math.hypot(shapePush(0, -STICK.fullAt).x, shapePush(0, -STICK.fullAt).z)).toBeCloseTo(1);
    const over = shapePush(3, 4);
    expect(Math.hypot(over.x, over.z)).toBeCloseTo(1);
  });

  it('keeps the direction the thumb pointed', () => {
    const push = shapePush(0.3, -0.4);
    expect(Math.atan2(push.x, push.z)).toBeCloseTo(Math.atan2(0.3, -0.4));
  });

  it('runs only near full tilt', () => {
    expect(shapePush(0.6, 0).run).toBe(false);
    expect(shapePush(1, 0).run).toBe(true);
    expect(shapePush(1, 0).x).toBeGreaterThan(MOVEMENT.runTilt);
  });

  it('is rest for a value that is not a number', () => {
    expect(shapePush(Number.NaN, 0)).toBe(STICK_REST);
  });
});

describe('the stick is at rest unless one live pointer holds it', () => {
  it('is at rest before anything touches it', () => {
    const stick = new StickMachine();
    expect(stick.vector).toBe(STICK_REST);
    expect(stick.held).toBe(false);
  });

  it('is at rest the moment a thumb lands, wherever in the zone it lands', () => {
    const stick = new StickMachine();
    stick.press({ ...thumb, x: 2, y: 2 });
    expect(stick.vector).toBe(STICK_REST);
  });

  it('does not move him for a thumb that only trembles', () => {
    expect(pushed(3, 2).vector).toBe(STICK_REST);
    expect(pushed(-4, 3).vector).toBe(STICK_REST);
  });

  it('pushes the way the thumb went from where it landed', () => {
    const { x, z } = pushed(0, -R).vector;
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(-1);
  });

  it.each([
    ['a lift', (s: StickMachine) => s.release(thumb.id)],
    ['a cancelled touch', (s: StickMachine) => s.release(thumb.id)],
    ['lost capture', (s: StickMachine) => s.release(thumb.id)],
    ['a reset from outside', (s: StickMachine) => s.reset()],
  ])('comes to rest on %s', (_, end) => {
    const stick = pushed(R, 0);
    expect(stick.vector.x).toBeGreaterThan(0.9);
    expect(end(stick)).toBe(true);
    expect(stick.vector).toBe(STICK_REST);
    expect(stick.held).toBe(false);
    expect(stick.knob).toEqual({ x: 0, y: 0 });
  });

  it('ignores a second finger: it neither steers nor lets go', () => {
    const stick = pushed(R, 0);
    expect(stick.press({ id: 8, x: 50, y: 650, kind: 'touch', primary: false })).toBe(false);
    stick.move(8, 0, 0);
    expect(stick.vector.x).toBeGreaterThan(0.9);
    expect(stick.release(8)).toBe(false);
    expect(stick.held).toBe(true);
  });

  it('ignores moves from a pointer that has already let go', () => {
    const stick = pushed(R, 0);
    stick.release(thumb.id);
    expect(stick.move(thumb.id, 0, 0)).toBe(false);
    expect(stick.vector).toBe(STICK_REST);
  });

  it('gives a new first thumb the stick when the old hold never ended', () => {
    /* The end of touch 7 was never delivered. Touch 9 is the first finger down, so 7 is gone. */
    const stick = pushed(R, 0);
    expect(stick.press({ id: 9, x: 60, y: 640, kind: 'touch', primary: true })).toBe(true);
    expect(stick.vector).toBe(STICK_REST);
    stick.release(9);
    expect(stick.held).toBe(false);
  });

  it('does not let a mouse take a stick a thumb is holding', () => {
    const stick = pushed(R, 0);
    expect(stick.press({ id: 1, x: 0, y: 0, kind: 'mouse', primary: true })).toBe(false);
  });

  it('draws the knob no further out than the travel', () => {
    const { x, y } = pushed(300, -400).knob;
    expect(Math.hypot(x, y)).toBeCloseTo(R);
  });
});

describe('where the pad is drawn', () => {
  it('is under the thumb when there is room', () => {
    expect(padCentre(150, 300, 122)).toBe(150);
  });
  it('is held inside the zone near an edge', () => {
    expect(padCentre(4, 300, 122)).toBe(61);
    expect(padCentre(298, 300, 122)).toBe(239);
  });
  it('is the middle of a zone narrower than the pad', () => {
    expect(padCentre(90, 97, 122)).toBe(48.5);
  });
});
