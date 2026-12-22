/**
 * Nothing outside a room is ever in its picture but through a window or a
 * doorway: rays are sent through the corners, the edges and the middle of
 * every playing size, from everywhere he can stand, and each must end in the
 * room or on the stage.
 */

import { describe, expect, it } from 'vitest';
import { buildObstacles, isWalkable } from '@roomate/sim';
import { LOFT_3B, MOVEMENT } from '@roomate/content';
import { DoubleSide, FrontSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { WALL_CORNER } from '../camera/wallFade.ts';
import { lensBeyond, stageGeometry, stageOf } from './homeStage.ts';

const { shell } = LOFT_3B;
if (shell === undefined) throw new Error('the loft has lost its shell');
const OBSTACLES = buildObstacles(LOFT_3B);
/** The resting lens: how far off him, how far down it looks, and how wide (`CAMERA_INDOOR`). */
const UPRIGHT = { out: 3.17, down: 18, fov: 70 };
const WIDE = { out: 4.17, down: 14, fov: 58 };
const SIZES = [
  { name: '390x844', aspect: 390 / 844, ...UPRIGHT },
  { name: '820x1180', aspect: 820 / 1180, ...UPRIGHT },
  { name: '844x390', aspect: 844 / 390, ...WIDE },
  { name: '1180x820', aspect: 1180 / 820, ...WIDE },
  { name: '1440x900', aspect: 1440 / 900, ...WIDE },
] as const;
/** The rooms on an outside wall that anybody may stand in so far. */
const ROOMS = LOFT_3B.rooms.filter((r) =>
  ['loft-yours', 'loft-living', 'loft-kitchen', 'loft-bathroom', 'loft-bosslady'].includes(r.id),
);
const EDGES = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1] as const;

interface Miss {
  readonly from: string;
  readonly through: string;
}

function misses(
  room: (typeof ROOMS)[number],
  size: (typeof SIZES)[number],
  turn: number,
  staged = true,
): Miss[] {
  if (shell === undefined) return [];
  const { room: stage, seesOut } = stageOf(LOFT_3B, shell, room);
  const { always, beyond } = stageGeometry(stage, seesOut);
  const material = new MeshBasicMaterial({ side: FrontSide });
  const ray = new Raycaster();
  const [w, e, n, s] = stage.lines;
  const found: Miss[] = [];
  for (let x = room.x[0] + 0.5; x < room.x[1]; x += 1) {
    for (let z = room.z[0] + 0.5; z < room.z[1]; z += 1) {
      if (!isWalkable(x, z, MOVEMENT.radius, OBSTACLES)) continue;
      const look = new Vector3(-1, 0, -1).normalize().applyAxisAngle(new Vector3(0, 1, 0), turn);
      const eye = new Vector3(x, 2.17, z).addScaledVector(look, -size.out * Math.SQRT2);
      const forward = look
        .clone()
        .multiplyScalar(Math.cos((size.down * Math.PI) / 180))
        .setY(-Math.sin((size.down * Math.PI) / 180));
      const right = new Vector3().crossVectors(forward, new Vector3(0, 1, 0)).normalize();
      const up = new Vector3().crossVectors(right, forward);
      const tall = Math.tan((size.fov * Math.PI) / 360);
      const set = [
        new Mesh(always, material),
        ...[...beyond]
          .filter(([side]) => lensBeyond(side, stage, eye.x, eye.z))
          .map(([, geometry]) => new Mesh(geometry, material)),
      ];
      for (const u of EDGES) {
        for (const v of EDGES) {
          const to = forward
            .clone()
            .addScaledVector(right, u * tall * size.aspect)
            .addScaledVector(up, v * tall)
            .normalize();
          /* Inside the room as far as the first of its faces is the room's own business. */
          const inside = [
            to.x < 0 ? (w - eye.x) / to.x : (e - eye.x) / to.x,
            to.z < 0 ? (n - eye.z) / to.z : (s - eye.z) / to.z,
            to.y < 0 ? -eye.y / to.y : (stage.ceiling - eye.y) / to.y,
          ];
          const ends = Math.min(...inside.filter((t) => t > 0));
          const at = eye.clone().addScaledVector(to, ends);
          /* A wall that stays loses its corner with the one taken away (`WALL_CORNER`). */
          const cut = (past: boolean): number => (past ? -WALL_CORNER : 0.01);
          const ownFace =
            at.x > w - cut(eye.x < w) &&
            at.x < e + cut(eye.x > e) &&
            at.z > n - cut(eye.z < n) &&
            at.z < s + cut(eye.z > s);
          if (ownFace) continue;
          ray.set(eye, to);
          if (staged && ray.intersectObjects(set, false).length > 0) continue;
          /* Or it came into the room by a wall taken away, and ends there. */
          const enters = [
            [(w - eye.x) / to.x, 'x'],
            [(e - eye.x) / to.x, 'x'],
            [(n - eye.z) / to.z, 'z'],
            [(s - eye.z) / to.z, 'z'],
          ].some(([t, axis]) => {
            if (typeof t !== 'number' || t <= 0) return false;
            const p = eye.clone().addScaledVector(to, t);
            const within = axis === 'x' ? p.z > n && p.z < s : p.x > w && p.x < e;
            /* In by one wall and out at once by the corner of the next is not into the room. */
            return within && p.y > 0 && p.y < stage.ceiling && ends > t + 0.4;
          });
          if (!enters)
            found.push({
              from: `${x.toFixed(1)}, ${z.toFixed(1)}`,
              through: `${String(u)}, ${String(v)}`,
            });
        }
      }
    }
  }
  return found;
}

describe('the stage a room stands on', () => {
  it.each(ROOMS.flatMap((room) => SIZES.map((size) => [room.id, size.name, room, size] as const)))(
    'closes %s off from everything outside it at %s',
    (_id, _name, room, size) => {
      expect(misses(room, size, 0)).toEqual([]);
    },
  );

  it.each([90, 180, 270])('closes your room off with the view turned %i degrees', (degrees) => {
    const yours = ROOMS.find((r) => r.id === 'loft-yours');
    if (yours === undefined) throw new Error('you have no room');
    for (const size of SIZES)
      expect(misses(yours, size, (degrees * Math.PI) / 180), size.name).toEqual([]);
  });

  it('never lies across the view of the street from inside', () => {
    const yours = ROOMS.find((r) => r.id === 'loft-yours');
    if (yours === undefined || shell === undefined) throw new Error('you have no room');
    const { room, seesOut } = stageOf(LOFT_3B, shell, yours);
    expect([...seesOut]).toEqual(['west']);
    const { always } = stageGeometry(room, seesOut);
    const mesh = new Mesh(always, new MeshBasicMaterial({ side: DoubleSide }));
    /* From the resting lens, through the glass, down to the doorsteps and up to the chimneys. */
    const eye = new Vector3(6.02, 2.16, 17.92);
    for (const z of [12.9, 14, 15.2]) {
      for (const y of [0.95, 1.8, 2.7]) {
        const to = new Vector3(0, y, z).sub(eye).normalize();
        const ray = new Raycaster(eye, to);
        expect(ray.intersectObject(mesh, false), `${String(y)}, ${String(z)}`).toEqual([]);
      }
    }
  });

  it('would be missed: with no stage the same rays go out past the floor at every wide size', () => {
    const yours = ROOMS.find((r) => r.id === 'loft-yours');
    if (yours === undefined) throw new Error('you have no room');
    for (const size of SIZES.filter((one) => one.aspect > 0.6))
      expect(misses(yours, size, 0, false).length, size.name).toBeGreaterThan(0);
  });
});
