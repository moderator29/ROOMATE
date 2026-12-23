import { describe, expect, it } from 'vitest';
import {
  CAMERA_HALL,
  CAMERA_ORBIT,
  CAMERA,
  INTERIORS,
  PORTALS,
  drawsItsOwnWalls,
  interiorAt,
  type InteriorDef,
} from '@roomate/content';
import { landingFor } from '../../world/place/arrive.ts';
import { indoorLens } from '../cameraFraming.ts';
import { insideHall, type HeldLens, type Spot } from './insideHall.ts';

const DEG = Math.PI / 180;
const HALLS = [
  ...new Map(
    Object.values(INTERIORS)
      .filter(({ id }) => drawsItsOwnWalls(id))
      .map((hall) => [hall.id, hall]),
  ).values(),
];
/** Upright, sideways and a wide screen. */
const ASPECTS = [390 / 844, 844 / 390, 1.6];
/** As far as he can turn the lens in a room. */
const YAWS = [-1, -0.5, 0, 0.5, 1].map((share) => CAMERA.yaw + share * CAMERA_ORBIT.indoorRange);
/** As near a wall as his own width lets him stand. */
const BODY_M = 0.3;

function wanted(x: number, z: number, yaw: number, aspect: number, arm: 'roomArm' | 'farArm') {
  const lens = indoorLens(aspect);
  const flat = lens[arm] * Math.cos(lens.pitch * DEG);
  const look: Spot = { x, y: lens.aimHeight, z };
  const at: Spot = {
    x: x + Math.sin(yaw * DEG) * flat,
    y: lens.aimHeight + lens[arm] * Math.sin(lens.pitch * DEG),
    z: z + Math.cos(yaw * DEG) * flat,
  };
  return { at, look, fov: lens.fov };
}

/** The whole edge of the floor, a step at a time, and the middle of it. */
function* edge({ width, depth }: InteriorDef): Generator<readonly [number, number]> {
  for (let x = BODY_M; x <= width - BODY_M; x += 0.25)
    for (const z of [BODY_M, depth / 2, depth - BODY_M]) yield [x, z];
  for (let z = BODY_M; z <= depth - BODY_M; z += 0.25)
    for (const x of [BODY_M, width - BODY_M]) yield [x, z];
}

const isInside = ({ x, z }: Spot, { width, depth }: InteriorDef): boolean =>
  x >= CAMERA_HALL.leastMetres - 0.06 &&
  z >= CAMERA_HALL.leastMetres - 0.06 &&
  x <= width - CAMERA_HALL.leastMetres + 0.06 &&
  z <= depth - CAMERA_HALL.leastMetres + 0.06;

/** Degrees between where the lens looks and his chest. */
function offCentre({ lens, look }: HeldLens, him: Spot): number {
  const a = [look.x - lens.x, look.y - lens.y, look.z - lens.z] as const;
  const b = [him.x - lens.x, him.y - lens.y, him.z - lens.z] as const;
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Math.acos(Math.min(1, dot / (Math.hypot(...a) * Math.hypot(...b)))) / DEG;
}

describe('the lens in a hall that draws its own walls', () => {
  it('is asked of the club and the terminal, and of whatever is built like them', () => {
    expect(HALLS.map(({ id }) => id).sort()).toEqual(['riverside-intl', 'the-deep-end']);
  });

  it('is inside them wherever he stands and however he turns it, with him in the picture', () => {
    let through = 0;
    for (const hall of HALLS)
      for (const aspect of ASPECTS)
        for (const arm of ['roomArm', 'farArm'] as const)
          for (const yaw of YAWS)
            for (const [x, z] of edge(hall)) {
              const { at, look, fov } = wanted(x, z, yaw, aspect, arm);
              if (!isInside(at, hall)) through += 1;
              const held = insideHall(at, look, hall);
              const where = `${hall.id} ${String(x)}, ${String(z)} at ${String(yaw)}`;
              expect(isInside(held.lens, hall), where).toBe(true);
              expect(offCentre(held, look), where).toBeLessThan(fov / 2);
              const far = Math.hypot(
                held.lens.x - look.x,
                held.lens.y - look.y,
                held.lens.z - look.z,
              );
              expect(far, where).toBeGreaterThan(2);
            }
    /* Left alone it went through the wall at thousands of them. */
    expect(through).toBeGreaterThan(5000);
  });

  it('is inside when he comes in by the door, where he lands a pace from the wall', () => {
    const doors = PORTALS.filter(
      ({ to }) => to !== null && drawsItsOwnWalls(interiorAt(to)?.id ?? ''),
    );
    expect(doors.length).toBeGreaterThan(0);
    for (const portal of doors) {
      const hall = interiorAt(portal.to ?? '');
      if (hall === null) continue;
      const { x, z } = landingFor(portal);
      for (const yaw of YAWS) {
        const { at, look } = wanted(x, z, yaw, ASPECTS[0] ?? 1, 'roomArm');
        expect(isInside(insideHall(at, look, hall).lens, hall), portal.id).toBe(true);
      }
    }
  });

  it('never jumps: a step of his is about a step of the lens', () => {
    const hall = HALLS.find(({ id }) => id === 'the-deep-end');
    if (hall === undefined) throw new Error('no club');
    for (const yaw of YAWS)
      for (let z = 0.4; z < hall.depth - 0.4; z += 0.05) {
        const lensAt = (at: number): Spot => {
          const { at: lens, look } = wanted(hall.width - at, at, yaw, ASPECTS[0] ?? 1, 'roomArm');
          return insideHall(lens, look, hall).lens;
        };
        const [a, b] = [lensAt(z), lensAt(z + 0.05)];
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.35);
      }
  });

  it('is left where it was in the middle of the floor', () => {
    const hall = { width: 40, depth: 40 };
    const { at, look } = wanted(20, 20, CAMERA.yaw, ASPECTS[0] ?? 1, 'roomArm');
    expect(insideHall(at, look, hall)).toEqual({ lens: at, look });
  });
});
