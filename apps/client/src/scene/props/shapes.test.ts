/**
 * The bake writes vertices straight into the finished arrays, so it is held
 * to what three's own geometry maths gives for the same part.
 */

import { describe, expect, it } from 'vitest';
import { BoxGeometry, BufferAttribute, Color } from 'three';
import {
  composeMatrix,
  geometryFor,
  mergeParts,
  paintParts,
  type Part,
  type PartShape,
} from './shapes.tsx';

const SHAPES: readonly PartShape[] = [
  { form: 'box', size: [1, 0.4, 0.2] },
  { form: 'round', size: [0.8, 0.5, 0.6] },
  { form: 'cylinder', top: 0.2, bottom: 0.3, height: 1 },
  { form: 'ball', radius: 0.4 },
  { form: 'disc', radius: 0.5 },
];

describe('baking parts', () => {
  it('puts every vertex and normal where three puts them', () => {
    const matrix = composeMatrix([1, 2, -3], [0.3, 1.1, -0.4], [1, 1.5, 0.7]);
    for (const shape of SHAPES) {
      const part: Part = { shape, colour: '#336699', at: [0, 0, 0] };
      const built = geometryFor(shape);
      const wanted = built.index ? built.toNonIndexed() : built;
      wanted.applyMatrix4(matrix);
      const [mesh] = mergeParts([{ part, matrix }]);
      for (const name of ['position', 'normal', 'uv']) {
        const want = wanted.getAttribute(name).array;
        const got = mesh?.geometry.getAttribute(name).array ?? [];
        expect(got.length).toBe(want.length);
        for (let i = 0; i < want.length; i += 1) expect(got[i]).toBeCloseTo(want[i] ?? NaN, 5);
      }
    }
  });

  it('lays a part’s colour over the shading a made shape came with', () => {
    const geometry = new BoxGeometry(1, 1, 1);
    const count = geometry.getAttribute('position').count;
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(0.5), 3));
    const part: Part = { shape: { form: 'made', geometry }, colour: '#ff0000', at: [0, 0, 0] };
    const [mesh] = paintParts([{ part, matrix: composeMatrix([0, 0, 0], [0, 0, 0]) }]);
    const colour = mesh?.geometry.getAttribute('color');
    expect(colour?.count).toBe(36);
    expect(colour?.getX(0)).toBeCloseTo(0.5, 5);
    expect(colour?.getY(0)).toBe(0);
  });

  it('paints each part its own colour in one mesh', () => {
    const matrix = composeMatrix([0, 0, 0], [0, 0, 0]);
    const shape: PartShape = { form: 'box', size: [1, 1, 1] };
    const meshes = paintParts([
      { part: { shape, colour: '#ff0000', at: [0, 0, 0] }, matrix },
      { part: { shape, colour: '#336699', at: [0, 0, 0] }, matrix },
    ]);
    expect(meshes).toHaveLength(1);
    const colour = meshes[0]?.geometry.getAttribute('color');
    const blue = new Color('#336699');
    expect(colour?.count).toBe(72);
    expect(colour?.getX(0)).toBeCloseTo(1, 5);
    expect(colour?.getZ(71)).toBeCloseTo(blue.b, 5);
  });
});
