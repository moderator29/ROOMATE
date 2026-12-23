import { describe, expect, it } from 'vitest';
import {
  MOVEMENT,
  STICK,
  STICK_FEELS,
  STICK_SCALE,
  STICK_SHAPES,
  STICK_SIZES,
} from '@roomate/content';
import { nearAny, shapePush, StickMachine, STICK_REST } from './stick.ts';

const R = STICK.radiusPx;
const EVEN = STICK_SHAPES.even;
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
    const edge = EVEN.deadZone * 0.99;
    for (let step = 0; step < 16; step += 1) {
      const angle = (step / 16) * Math.PI * 2;
      expect(shapePush(Math.cos(angle) * edge, Math.sin(angle) * edge)).toBe(STICK_REST);
    }
  });

  it('starts from a crawl just outside the dead zone, not from a jump', () => {
    const push = shapePush(EVEN.deadZone + 0.02, 0);
    expect(push.x).toBeGreaterThan(0);
    expect(push.x).toBeLessThan(0.05);
  });

  it('reaches full tilt before the end of the travel and never passes it', () => {
    expect(Math.hypot(shapePush(0, -EVEN.fullAt).x, shapePush(0, -EVEN.fullAt).z)).toBeCloseTo(1);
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

describe('a stick that follows the thumb', () => {
  it('stands under the thumb and stays there inside the rim', () => {
    expect(pushed(0, 0).centre).toEqual({ x: thumb.x, y: thumb.y });
    expect(pushed(R - 1, 0).centre).toEqual({ x: thumb.x, y: thumb.y });
  });

  it('comes along behind the thumb, never more than one travel away', () => {
    const { centre } = pushed(200, 0);
    expect(centre.x).toBeCloseTo(thumb.x + 200 - R);
    expect(centre.y).toBeCloseTo(thumb.y);
    const slant = pushed(300, -400);
    expect(Math.hypot(thumb.x + 300 - slant.centre.x, thumb.y - 400 - slant.centre.y)).toBeCloseTo(
      R,
    );
  });

  it('gives full speed at the rim and no more for a longer stretch', () => {
    expect(pushed(R, 0).vector.x).toBeCloseTo(1);
    expect(pushed(400, 0).vector.x).toBeCloseTo(1);
  });

  it('answers a turn back at once, however far past the rim the thumb went', () => {
    const stick = pushed(300, 0);
    /* Twelve pixels back he has slowed; the old stick was still flat out 262 px later. */
    stick.move(thumb.id, thumb.x + 288, thumb.y);
    expect(stick.vector.x).toBeLessThan(0.7);
    expect(stick.vector.run).toBe(false);
    /* One travel and a little back he already walks the other way. */
    stick.move(thumb.id, thumb.x + 300 - R - 12, thumb.y);
    expect(stick.vector.x).toBeLessThan(0);
    /* Two travels back he runs. */
    stick.move(thumb.id, thumb.x + 300 - 2 * R, thumb.y);
    expect(stick.vector.x).toBeCloseTo(-1);
    expect(stick.vector.run).toBe(true);
  });

  it('starts the next press from the thumb, not from where it was towed', () => {
    const stick = pushed(300, 0);
    stick.release(thumb.id);
    stick.press({ ...thumb, x: 40, y: 700 });
    expect(stick.centre).toEqual({ x: 40, y: 700 });
    expect(stick.vector).toBe(STICK_REST);
  });
});

describe('a thumb that stays down under a card', () => {
  it('pushes nothing while the card is up, and the same as before when it goes', () => {
    const stick = pushed(R, 0);
    const before = stick.vector;
    expect(stick.setAside()).toBe(true);
    expect(stick.held).toBe(false);
    expect(stick.vector).toBe(STICK_REST);
    expect(stick.takeUp()).toBe(true);
    expect(stick.held).toBe(true);
    expect(stick.vector).toEqual(before);
  });

  it('is found where it has moved to meanwhile', () => {
    const stick = pushed(R, 0);
    stick.setAside();
    stick.move(thumb.id, thumb.x, thumb.y + R);
    expect(stick.vector).toBe(STICK_REST);
    stick.takeUp();
    expect(stick.vector.z).toBeGreaterThan(0.9);
  });

  it('is not remembered once it has lifted, or once the page was left', () => {
    const lifted = pushed(R, 0);
    lifted.setAside();
    lifted.release(thumb.id);
    expect(lifted.takeUp()).toBe(false);
    const left = pushed(R, 0);
    left.setAside();
    left.reset();
    expect(left.takeUp()).toBe(false);
  });

  it('is remembered through a second card', () => {
    const stick = pushed(R, 0);
    stick.setAside();
    stick.setAside();
    expect(stick.takeUp()).toBe(true);
  });
});

describe('a stick near the edge of the glass', () => {
  function atEdge(room: number): StickMachine {
    const stick = new StickMachine();
    stick.press({ ...thumb, x: room, room });
    return stick;
  }

  it('reaches full speed towards the edge in the room there is', () => {
    const stick = atEdge(26);
    stick.move(thumb.id, 0, thumb.y);
    expect(stick.vector.x).toBeCloseTo(-1);
    expect(stick.vector.run).toBe(true);
  });

  it('is still at rest as it lands, and for a thumb that trembles', () => {
    const stick = atEdge(4);
    expect(stick.vector).toBe(STICK_REST);
    stick.move(thumb.id, 4 + 4, thumb.y + 3);
    expect(stick.vector).toBe(STICK_REST);
  });

  it('keeps its whole travel anywhere else', () => {
    const stick = atEdge(300);
    stick.move(thumb.id, 300 + 26, thumb.y);
    expect(stick.vector.run).toBe(false);
  });
});

describe('a fixed stick', () => {
  const centre = { x: 80, y: 760 };
  function fixed(x: number, y: number): StickMachine {
    const stick = new StickMachine();
    stick.press({ ...thumb, x, y, centre });
    return stick;
  }

  it('reads the press from its own centre', () => {
    expect(fixed(80, 760).vector).toBe(STICK_REST);
    expect(fixed(80 + R, 760).vector.x).toBeCloseTo(1);
    expect(fixed(80, 760 - R).vector.z).toBeCloseTo(-1);
  });

  it('never moves its centre, and holds the knob on the rim', () => {
    const stick = fixed(80, 760);
    stick.move(thumb.id, 380, 760);
    expect(stick.centre).toEqual(centre);
    expect(stick.knob).toEqual({ x: R, y: 0 });
    expect(stick.vector.x).toBeCloseTo(1);
  });

  it('comes to rest when the thumb lifts away from the centre', () => {
    const stick = fixed(80 + R, 760);
    stick.release(thumb.id);
    expect(stick.vector).toBe(STICK_REST);
    expect(stick.knob).toEqual({ x: 0, y: 0 });
  });
});

describe('the edge of a run', () => {
  it('does not flick between a walk and a run under a thumb held on it', () => {
    const stick = pushed(R, 0);
    const edge = R * 0.8;
    let changes = 0;
    let was = stick.vector.run;
    for (let step = 0; step < 40; step += 1) {
      stick.move(thumb.id, thumb.x + edge + (step % 2 === 0 ? 1 : -1), thumb.y);
      if (stick.vector.run !== was) changes += 1;
      was = stick.vector.run;
    }
    expect(changes).toBeLessThanOrEqual(1);
  });

  it('is a walk again well before he stands still', () => {
    const stick = pushed(R, 0);
    stick.move(thumb.id, thumb.x + R * 0.6, thumb.y);
    expect(stick.vector.run).toBe(false);
    expect(stick.vector.x).toBeGreaterThan(0);
  });
});

describe('the sizes and the feels', () => {
  it('all rest under a trembling thumb and all run at the rim', () => {
    for (const size of STICK_SIZES) {
      for (const feel of STICK_FEELS) {
        const radius = R * STICK_SCALE[size];
        const stick = new StickMachine({ radius, shape: STICK_SHAPES[feel] });
        stick.press(thumb);
        stick.move(thumb.id, thumb.x + 4, thumb.y + 3);
        expect(stick.vector, `${size} ${feel} trembling`).toBe(STICK_REST);
        stick.move(thumb.id, thumb.x + radius, thumb.y);
        expect(stick.vector.run, `${size} ${feel} at the rim`).toBe(true);
      }
    }
  });

  it('gives more for the same push the quicker it is set', () => {
    const at = (feel: 'gentle' | 'even' | 'quick'): number =>
      shapePush(0.6, 0, STICK_SHAPES[feel]).x;
    expect(at('gentle')).toBeLessThan(at('even'));
    expect(at('even')).toBeLessThan(at('quick'));
  });
});

describe('a press by a button', () => {
  const key = { left: 100, right: 150, top: 600, bottom: 650 };
  it('is the button within the clear distance, on every side and corner', () => {
    expect(nearAny(125, 625, [key], 12)).toBe(true);
    expect(nearAny(90, 625, [key], 12)).toBe(true);
    expect(nearAny(125, 661, [key], 12)).toBe(true);
    expect(nearAny(158, 658, [key], 12)).toBe(true);
  });
  it('is the stick past it, and by a button that has no size', () => {
    expect(nearAny(87, 625, [key], 12)).toBe(false);
    expect(nearAny(160, 660, [key], 12)).toBe(false);
    expect(nearAny(100, 600, [{ left: 100, right: 100, top: 600, bottom: 600 }], 12)).toBe(false);
  });
});
