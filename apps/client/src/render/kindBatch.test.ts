import { BoxGeometry, Color, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { PROP_KINDS, propGeometry, propMaterial } from '../world/life/crowdProps.ts';
import { buildBikeKit } from '../world/transit/bicycles.ts';
import { kindBatch } from './kindBatch.ts';

const batch = (capacity: number) =>
  kindBatch(
    [
      ['box', new BoxGeometry()],
      ['card', new PlaneGeometry()],
    ],
    new MeshBasicMaterial(),
    capacity,
  );
const at = (x: number): Matrix4 => new Matrix4().makeTranslation(x, 0, 0);

describe('kindBatch', () => {
  it('shows what this frame put in, and hides what only the last one had', () => {
    const b = batch(4);
    b.begin();
    b.put('box', at(1));
    b.put('card', at(2));
    b.end();
    expect([0, 1, 2].map((i) => b.mesh.getVisibleAt(i))).toEqual([true, true, false]);
    b.begin();
    b.put('card', at(3));
    b.end();
    expect([0, 1].map((i) => b.mesh.getVisibleAt(i))).toEqual([true, false]);
    expect(b.mesh.getMatrixAt(0, new Matrix4()).elements[12]).toBe(3);
  });

  it('is coloured before anything is put in, so its shader is built once', () => {
    /* What three asks when it chooses the shader. */
    const { _colorsTexture } = batch(2).mesh as unknown as { _colorsTexture: unknown };
    expect(_colorsTexture).not.toBeNull();
  });

  it('gives a slot the shape and colour of whoever has it now', () => {
    const b = batch(2);
    b.begin();
    b.put('box', at(0), new Color('#ff0000'));
    b.end();
    const box = b.mesh.getGeometryIdAt(0);
    b.begin();
    b.put('card', at(0), new Color('#0000ff'));
    b.end();
    expect(b.mesh.getGeometryIdAt(0)).not.toBe(box);
    expect(b.mesh.getColorAt(0, new Color()).getHexString()).toBe('0000ff');
  });

  it('is not drawn at all while empty, and never overfills', () => {
    const b = batch(1);
    b.begin();
    b.end();
    expect(b.mesh.visible).toBe(false);
    b.begin();
    b.put('box', at(0));
    b.put('box', at(1));
    b.end();
    expect(b.mesh.visible).toBe(true);
    expect(b.mesh.getMatrixAt(0, new Matrix4()).elements[12]).toBe(0);
  });
});

describe('the street kits drawn through it', () => {
  it('takes every part of a bicycle, and everything people carry', () => {
    const kit = buildBikeKit();
    const bikes = Object.values(kit.shapes).flatMap(({ id, frame, front }) => [
      [`frame:${id}`, frame] as const,
      [`front:${id}`, front] as const,
    ]);
    const parts = [...bikes, ['wheel', kit.wheel] as const, ['cranks', kit.cranks] as const];
    expect(() => kindBatch<string>(parts, kit.material, 5)).not.toThrow();
    const props = PROP_KINDS.map((kind) => [kind, propGeometry(kind)] as const);
    expect(() => kindBatch(props, propMaterial(), 5)).not.toThrow();
  });
});
