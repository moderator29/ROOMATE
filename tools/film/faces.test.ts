import { describe, expect, it } from 'vitest';
import { lightOf } from './faces.ts';

describe('how bright a face is', () => {
  it('reads the circle of the face and nothing beside it', () => {
    const [width, height] = [40, 20];
    const grey = Buffer.alloc(width * height, 200);
    for (let v = 5; v < 15; v += 1) for (let u = 5; u < 15; u += 1) grey[v * width + u] = 50;
    const faces = [
      { id: 'boss', x: 0.25, y: 0.5, r: 0.2 },
      { id: 'gymbro', x: 0.75, y: 0.5, r: 0.2 },
    ];
    expect(lightOf(grey, width, faces)).toEqual([
      { id: 'boss', light: 50 },
      { id: 'gymbro', light: 200 },
    ]);
  });
});
