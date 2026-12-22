import { describe, expect, it } from 'vitest';
import { FOOD_PROPS } from '@roomate/content';
import { FOOD_KINDS, foodParts, type FoodKind } from './index.ts';
import { Matrix4, Vector3 } from 'three';
import { paintParts, placeParts } from '../shapes.tsx';

/** Triangles a food may be across the room. */
const FAR_MOST = 300;
/** Metres a food's real size may differ from the size the registry gives. */
const NEAR_ENOUGH = 0.012;

function measured(kind: FoodKind, height: number, fine: boolean) {
  const meshes = paintParts(placeParts(foodParts(kind, height, fine), new Matrix4()));
  let triangles = 0;
  const [low, high] = [new Vector3(9, 9, 9), new Vector3(-9, -9, -9)];
  for (const { geometry } of meshes) {
    triangles += geometry.getAttribute('position').count / 3;
    geometry.computeBoundingBox();
    if (geometry.boundingBox !== null) {
      low.min(geometry.boundingBox.min);
      high.max(geometry.boundingBox.max);
    }
  }
  return { triangles, size: high.sub(low), meshes };
}

describe('the food builders', () => {
  it('has a registry row for every kind it builds', () => {
    const kinds = Object.values(FOOD_PROPS).map((food) => food.kind);
    expect([...FOOD_KINDS].sort()).toEqual([...kinds].sort());
  });

  it.each(Object.entries(FOOD_PROPS))('%s is as heavy and as big as its row says', (_, food) => {
    const near = measured(food.kind as FoodKind, food.height, true);
    expect(near.triangles).toBe(food.triangles);
    expect(Math.abs(near.size.x - food.width)).toBeLessThan(NEAR_ENOUGH);
    expect(Math.abs(near.size.y - food.height)).toBeLessThan(NEAR_ENOUGH);
    expect(Math.abs(near.size.z - food.depth)).toBeLessThan(NEAR_ENOUGH);
  });

  it.each(Object.entries(FOOD_PROPS))('%s is light across the room', (_, food) => {
    expect(measured(food.kind as FoodKind, food.height, false).triangles).toBeLessThan(FAR_MOST);
  });
});
