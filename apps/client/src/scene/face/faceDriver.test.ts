import { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { driveFace, setFaceDriver, type FaceInput } from './faceDriver.ts';

describe('the face seam', () => {
  it('does nothing until a driver is registered, then hands it every face', () => {
    const scene = new Object3D();
    driveFace({ scene, characterId: 'boss', expression: 'happy', delta: 0.016 });
    const seen: FaceInput[] = [];
    const remove = setFaceDriver((input) => seen.push(input));
    driveFace({ scene, characterId: 'boss', expression: 'angry', delta: 0.016 });
    remove();
    driveFace({ scene, characterId: 'boss', expression: 'surprised', delta: 0.016 });
    expect(seen.map((input) => input.expression)).toEqual(['angry']);
  });
});
