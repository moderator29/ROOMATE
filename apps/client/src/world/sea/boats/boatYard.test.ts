/**
 * The harbour's boats in one call a paint, each where its group is: it was
 * seven draws and a plate for every boat afloat.
 */

import { BatchedMesh, Group, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BOAT_SPECS } from '@roomate/content';
import { BOAT_SLOTS, buildBoat, type BoatSlot } from './boatKit.ts';
import { makeLettering } from './boatLettering.ts';
import { BoatYard } from './boatYard.ts';

const materials = Object.fromEntries(
  BOAT_SLOTS.map((slot) => [slot, new MeshBasicMaterial()]),
) as Record<BoatSlot, MeshBasicMaterial>;
const paint = { hull: '#224466', canvas: '#ffffff', accent: '#cc3322' };
const plate = { name: 'Test', registration: 'T 1', dark: false, width: 2, height: 0.5 };

function harbour(boats: number) {
  const scene = new Group();
  const yard = new BoatYard(materials, makeLettering([['Test', 'T 1']]), boats);
  scene.add(yard.group);
  const kinds = ['sail', 'motor', 'fishing', 'yacht', 'speed'] as const;
  const afloat = Array.from({ length: boats }, (_, i) => {
    const kind = kinds[i % kinds.length] ?? 'sail';
    const outer = new Group();
    const place = new Group();
    outer.add(place);
    scene.add(outer);
    const away = yard.add(
      { parts: buildBoat(BOAT_SPECS[kind]), paint, spec: BOAT_SPECS[kind], plate },
      place,
    );
    return { outer, away };
  });
  const hull = yard.group.children.find((child) => child.name === 'boats-hull');
  if (!(hull instanceof BatchedMesh)) throw new Error('no hulls');
  const at = (id: number): Vector3 => {
    const m = new Matrix4();
    hull.getMatrixAt(id, m);
    return new Vector3().setFromMatrixPosition(m);
  };
  return { scene, yard, afloat, hull, at };
}

describe('the harbour yard', () => {
  it('draws twenty boats of five designs in eight calls', () => {
    const { yard, hull } = harbour(20);
    expect(yard.calls).toBeLessThanOrEqual(BOAT_SLOTS.length + 1);
    expect(hull.instanceCount).toBe(20);
  });

  it('puts each boat where its group is in the frame it moves', () => {
    const { scene, afloat, at } = harbour(3);
    afloat.forEach(({ outer }, i) => outer.position.set(i * 10, 1, -i));
    scene.updateMatrixWorld();
    expect(at(1).toArray()).toEqual([10, 1, -1]);
    afloat[1]?.outer.position.set(12, 2, 5);
    scene.updateMatrixWorld();
    expect(at(1).toArray()).toEqual([12, 2, 5]);
    expect(at(2).toArray()).toEqual([20, 1, -2]);
  });

  it('gives a boat that has gone its place back', () => {
    const { yard, afloat, hull } = harbour(4);
    afloat[2]?.away();
    afloat[2]?.away();
    expect(hull.instanceCount).toBe(3);
    const spec = BOAT_SPECS.sail;
    yard.add({ parts: buildBoat(spec), paint, spec, plate }, new Group());
    expect(hull.instanceCount).toBe(4);
  });
});
