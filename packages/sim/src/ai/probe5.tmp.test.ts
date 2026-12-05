import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { findPath, type NavGrid } from './navigate.js';
import { buildObstacles } from '../world/obstacles.js';
import { isWalkable } from '../world/collision.js';

function gridAt(radius: number): NavGrid {
  const cell = 0.25;
  const cols = Math.ceil(FLAT_3B.width / cell);
  const rows = Math.ceil(FLAT_3B.depth / cell);
  const obstacles = buildObstacles(FLAT_3B);
  const walkable = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < cols; c += 1)
      walkable[r * cols + c] = isWalkable((c + 0.5) * cell, (r + 0.5) * cell, radius, obstacles)
        ? 1
        : 0;
  return { cell, cols, rows, walkable };
}

describe('probe', () => {
  it('paths', () => {
    const lines: string[] = [];
    for (const radius of [0.3, 0.25, 0.2, 0.15, 0.1]) {
      const g = gridAt(radius);
      const spots: [string, number, number][] = [
        ['bedroom-b', 5.8, 7.5],
        ['sink', 10.8, 1.2],
        ['bathroom', 10.5, 7.5],
        ['bedroom-a', 2.2, 7.5],
        ['balcony', 8.2, 7.5],
        ['laundry', 11, 5.5],
      ];
      const reach = spots
        .slice(1)
        .map(
          ([name, x, z]) =>
            `${name}:${findPath(g, { x: 5.5, z: 3.2 }, { x, z }).length > 0 ? 'ok' : 'NO'}`,
        );
      lines.push(
        `radius ${radius} walk ${g.walkable.reduce<number>((a, b) => a + b, 0)} living->${reach.join(' ')} living->bedroom-b:${findPath(g, { x: 5.5, z: 3.2 }, { x: 5.8, z: 7.5 }).length > 0 ? 'ok' : 'NO'}`,
      );
    }
    const grid = gridAt(0.3);
    const walkable = grid.walkable.reduce<number>((a, b) => a + b, 0);
    const route = findPath(grid, { x: 5.8, z: 7.5 }, { x: 10.8, z: 1.2 });
    const route2 = findPath(grid, { x: 5.8, z: 7.0 }, { x: 10.8, z: 1.2 });
    writeFileSync(
      '/tmp/claude-0/s/217948030070/scratchpad/probe5.txt',
      lines.join('\n') +
        `\ncell ${grid.cell} ${grid.cols}x${grid.rows} walkable ${walkable}/${grid.walkable.length}\n` +
        `route ${JSON.stringify(route)}\nroute2 ${JSON.stringify(route2)}\n` +
        Array.from({ length: grid.rows }, (_, r) =>
          Array.from({ length: grid.cols }, (_, c) =>
            grid.walkable[r * grid.cols + c] ? '.' : '#',
          ).join(''),
        ).join('\n'),
    );
    expect(true).toBe(true);
  });
});
