import { describe, expect, it } from 'vitest';
import { TERN_LANDING_12 } from '@roomate/content';
import { AIM_HEIGHT, wallsCutFor } from './Apartment.tsx';

const { walls, rooms } = TERN_LANDING_12;
const middle = [
  (Math.min(...rooms.map(({ x }) => x[0])) + Math.max(...rooms.map(({ x }) => x[1]))) / 2,
  (Math.min(...rooms.map(({ z }) => z[0])) + Math.max(...rooms.map(({ z }) => z[1]))) / 2,
] as const;

/** What goes for a lens on 12A's own wall, looking west along it this many degrees down. */
function cutAt(eyeY: number, down: number): readonly string[] {
  const eye = [7.4, eyeY, 0.5] as const;
  const away = down <= 0 ? 0 : (eyeY - AIM_HEIGHT) / Math.tan((down * Math.PI) / 180);
  return wallsCutFor(walls, middle, eye, [eye[0] - away, eye[2]]).map(({ id }) => id);
}

describe('the walls that go for a directed camera', () => {
  const beside = walls.filter(({ from, to }) => from[1] === to[1] && from[1] < 0.5);

  it('leave the wall it looks along, with the door he knocks at in it', () => {
    expect(beside.length).toBeGreaterThan(0);
    for (const { id } of beside) {
      expect(cutAt(1.05, 7), id).not.toContain(id);
      expect(cutAt(1.05, 0), `${id}, looking level`).not.toContain(id);
    }
  });

  it('take the wall beside it when it looks steeply down', () => {
    for (const { id } of beside) expect(cutAt(3, 45), id).toContain(id);
  });
});
