/** A thumb held still keeps his line; moved, it goes the way it looks. */
import { describe, expect, it } from 'vitest';
import { STICK_HOLD } from '@roomate/content';
import { HeldThumb } from './heldThumb.ts';

const DEG = Math.PI / 180;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
const DIRECTIONS = [0, 45, 90, 135, 180, 225, 270, 315] as const;
const ROUND = [-180, -135, -90, -45, 0, 45, 90, 135, 180] as const;

/** Held at `points` while the picture comes round by `round`, then moved `by` degrees along the rim. */
function held(points: number, round: number, by: number): { was: number; is: number } {
  const thumb = new HeldThumb();
  const push = (at: number, yaw: number): number =>
    thumb.lineOf(Math.sin(at * DEG), Math.cos(at * DEG), yaw, 0, 'eased');
  const first = push(points, 0);
  for (let i = 1; i <= 40; i += 1) expect(push(points, (round * i) / 40)).toBe(first);
  let line = first;
  for (let i = 0; i < 40; i += 1) line = push(points + by, round);
  /* As it is drawn: 0 is down the glass, 180 is up it. */
  return { was: wrap(first - round), is: wrap(line - round) };
}

describe('a thumb that stays on the glass', () => {
  it.each(DIRECTIONS)(
    'at %d degrees, held still, keeps his line however the picture turns',
    (at) => {
      for (const round of ROUND) held(at, round, 0);
    },
  );

  it.each(DIRECTIONS)('at %d degrees, moved a little, goes as it looks on the screen', (at) => {
    for (const round of ROUND)
      for (const by of [12, -12]) {
        const { was, is } = held(at, round, by);
        const where = `the picture round by ${String(round)}, moved by ${String(by)}`;
        if (Math.abs(wrap(at + by - was)) <= STICK_HOLD.meets) {
          /* It points about the way he goes: he goes where it points. */
          expect(wrap(is - at - by), where).toBeCloseTo(0, 6);
          continue;
        }
        /* It is somewhere else on the stick: he goes over to the side it was moved to, and a little. */
        const movedX = Math.sin((at + by) * DEG) - Math.sin(at * DEG);
        const movedZ = Math.cos((at + by) * DEG) - Math.cos(at * DEG);
        const goneX = Math.sin(is * DEG) - Math.sin(was * DEG);
        const goneZ = Math.cos(is * DEG) - Math.cos(was * DEG);
        expect(movedX * goneX + movedZ * goneZ, where).toBeGreaterThanOrEqual(-1e-9);
        expect(Math.abs(wrap(is - was)), where).toBeLessThan(25);
      }
  });

  it('means where it points, once it is moved to about where he goes', () => {
    /* The picture came round by thirty, and he put his thumb after it. */
    const { is } = held(180, 30, -30);
    expect(is).toBeCloseTo(150, 6);
  });

  it('takes a slip for nothing', () => {
    const { was, is } = held(180, 120, 3);
    expect(is).toBe(was);
  });

  it('is read in full after a swing, and comes round to it without a snap', () => {
    const thumb = new HeldThumb();
    let line = thumb.lineOf(0, -1, 0, 0, 'eased');
    const lines: number[] = [line];
    for (let i = 0; i < 30; i += 1) {
      line = thumb.lineOf(1, 0, 40, 0, 'eased');
      lines.push(line);
    }
    expect(wrap(line - 130)).toBeCloseTo(0, 6);
    lines.slice(1).forEach((next, i) => {
      expect(Math.abs(next - (lines[i] ?? next))).toBeLessThanOrEqual(STICK_HOLD.turnsBy + 1e-9);
    });
  });

  it('reads a key at once, and a new press afresh', () => {
    const thumb = new HeldThumb();
    thumb.lineOf(0, -1, 0, 0, 'once');
    expect(wrap(thumb.lineOf(1, 0, 40, 0, 'once') - 130)).toBeCloseTo(0, 6);
    thumb.release();
    expect(wrap(thumb.lineOf(0, -1, 90, 0, 'eased') - 270)).toBeCloseTo(0, 6);
  });

  it('follows a turn of his own hand degree for degree', () => {
    const thumb = new HeldThumb();
    const first = thumb.lineOf(0, -1, 0, 0, 'eased');
    expect(thumb.lineOf(0, -1, 30, 30, 'eased')).toBeCloseTo(first + 30, 6);
  });
});
