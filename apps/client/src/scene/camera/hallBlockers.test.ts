import { describe, expect, it } from 'vitest';
import {
  GALLERIA_INTERIOR,
  INTERIORS,
  STATION_INTERIOR,
  interiorSetting,
  type InteriorDef,
} from '@roomate/content';
import { clearCameraFraction, yawOffset } from '@roomate/world';
import { hallBlockers } from './hallBlockers.ts';

/** The following camera's arm, about as the street lens has it. */
const ARM = 5;
const PITCH = 12;

function lensAt(hall: InteriorDef, x: number, z: number, yaw: number): { x: number; z: number } {
  const offset = yawOffset(ARM, PITCH, yaw);
  const clear = clearCameraFraction(hallBlockers(hall), { x, y: 1.1, z }, offset);
  return { x: x + offset.x * clear, z: z + offset.z * clear };
}

describe('the camera in a great hall', () => {
  it('is asked for by the mall and the station, and by no ordinary room', () => {
    const halls = Object.values(INTERIORS)
      .filter((interior) => interiorSetting(interior.id).hall === true)
      .map((interior) => interior.id);
    expect(halls).toContain(GALLERIA_INTERIOR.id);
    expect(halls).toContain(STATION_INTERIOR.id);
    expect(halls).not.toContain('flat-3b');
  });

  it.each([GALLERIA_INTERIOR, STATION_INTERIOR])('never leaves $id by its walls', (hall) => {
    for (const spawn of hall.spawnPoints)
      for (let yaw = 0; yaw < 360; yaw += 30) {
        const lens = lensAt(hall, spawn.x, spawn.z, yaw);
        expect(lens.x).toBeGreaterThan(0);
        expect(lens.x).toBeLessThan(hall.width);
        expect(lens.z).toBeGreaterThan(0);
        expect(lens.z).toBeLessThan(hall.depth);
      }
  });

  it('gives him the whole arm where he comes in, looking the way he faces', () => {
    const spawn = GALLERIA_INTERIOR.spawnPoints[0] ?? { x: 0, z: 0 };
    /* He comes in facing east; the lens is behind him, to the west. */
    const offset = yawOffset(ARM, PITCH, 270);
    const clear = clearCameraFraction(
      hallBlockers(GALLERIA_INTERIOR),
      { x: spawn.x, y: 1.1, z: spawn.z },
      offset,
    );
    expect(clear).toBe(1);
  });
});
