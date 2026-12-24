import { expect, it } from 'vitest';
import { Raycaster, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { TOWER_SHADOW } from '@roomate/content';
import { openSheet } from './shadowSheet.ts';

const sheet = new Mesh(openSheet(), new MeshBasicMaterial());
const covered = (x: number, y: number): number =>
  new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(sheet).length;

it('is whole wherever the shadow shows, faces up, and has one hole', () => {
  const { span, fadeFrom } = TOWER_SHADOW;
  for (let i = 0; i < 64; i += 1) {
    const turn = (i / 64) * Math.PI * 2 + 0.01;
    for (const far of [fadeFrom + 0.1, 100, span / 2 - 1])
      expect(covered(Math.cos(turn) * far, Math.sin(turn) * far)).toBeGreaterThan(0);
  }
  expect(covered(0, 0)).toBe(0);
  expect(covered(fadeFrom / 2, fadeFrom / 2)).toBe(0);
});
