import { describe, expect, it } from 'vitest';
import { clearLine, isWalkable, type Obstacles } from './collision.js';

const TABLE: Obstacles = {
  boxes: [{ minX: 2, maxX: 3, minZ: 2, maxZ: 3 }],
  arena: { minX: 0, maxX: 6, minZ: 0, maxZ: 6 },
};

describe('a clear line across the floor', () => {
  it('says the same as walking every centimetre of it', () => {
    const radius = 0.3;
    const points: { x: number; z: number }[] = [];
    for (let x = 0.4; x < 6; x += 0.47) {
      for (let z = 0.4; z < 6; z += 0.53) points.push({ x, z });
    }
    for (const a of points) {
      for (const b of points) {
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.01));
        /* Shaved by a millimetre each way, so a line that only grazes counts for neither. */
        const walked = (size: number): boolean => {
          for (let i = 0; i <= steps; i += 1) {
            const t = i / steps;
            const at = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
            if (!isWalkable(at.x, at.z, size, TABLE)) return false;
          }
          return true;
        };
        if (walked(radius + 0.001)) expect(clearLine(a, b, radius, TABLE)).toBe(true);
        if (!walked(radius - 0.001)) expect(clearLine(a, b, radius, TABLE)).toBe(false);
      }
    }
  });
});
