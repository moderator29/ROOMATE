import { Mesh, type Camera, type Scene, type WebGLRenderer } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { BEHIND_WALLS_LAYER, drawRooms, standsInRoom } from './behindWalls.ts';

const drawOnce = (mesh: Mesh): void => {
  mesh.onAfterRender(
    undefined as unknown as WebGLRenderer,
    undefined as unknown as Scene,
    undefined as unknown as Camera,
    mesh.geometry,
    mesh.material as never,
    undefined as never,
  );
};
const LENS = 1;
const OFF = 1 << BEHIND_WALLS_LAYER;

describe('furniture behind walls', () => {
  afterEach(() => {
    drawRooms(null);
  });

  it('is drawn once before it is ever left out, so its pictures are on the card', () => {
    const bed = new Mesh();
    const undo = standsInRoom(bed, 'bedroom-a');
    drawRooms(new Set(['corridor']));
    expect(bed.layers.mask).toBe(LENS);
    drawOnce(bed);
    drawRooms(new Set(['corridor']));
    expect(bed.layers.mask).toBe(OFF);
    drawRooms(new Set(['corridor', 'bedroom-a']));
    expect(bed.layers.mask).toBe(LENS);
    undo();
  });

  it('stays visible to the sun, which looks at its layer', () => {
    const bed = new Mesh();
    const undo = standsInRoom(bed, 'bedroom-a');
    drawOnce(bed);
    drawRooms(new Set());
    expect(bed.visible).toBe(true);
    undo();
    expect(bed.layers.mask).toBe(LENS);
  });
});
