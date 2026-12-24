import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { expect, it } from 'vitest';
import { tileGeometry } from './tileGeometry.ts';
import { weldPlaced, type Placed } from './weldPlaced.ts';

const SHAPES = [
  new BoxGeometry(1, 1, 1),
  new CylinderGeometry(1, 0.8, 1, 9),
  new TorusGeometry(0.4, 0.03, 5, 12, Math.PI),
  new BoxGeometry(1, 2, 1).toNonIndexed(),
];
const COLOURS = ['#8b6a48', '#e8e6dc'];

const street = (coloured: boolean): Placed[] =>
  Array.from({ length: 40 }, (_, i) => ({
    /* Safe: the remainder is always one of the four. */
    geometry: SHAPES[i % SHAPES.length] as BufferGeometry,
    at: new Matrix4().compose(
      new Vector3(i * 1.7 - 20, (i % 3) * 0.4, Math.sin(i) * 9),
      new Quaternion().setFromEuler(new Euler(i * 0.1, i * 0.7, i * 0.05)),
      new Vector3(0.1 + (i % 5) * 0.3, 1.4, 0.5),
    ),
    ...(coloured ? { colour: COLOURS[i % 2] } : {}),
  }));

/** Every one copied out, merged, and its shared corners looked for among all of them. */
function theLongWay(list: readonly Placed[]): BufferGeometry {
  const copies = list.map(({ geometry, at, colour }) => {
    const copy = geometry.index === null ? geometry.clone() : geometry.toNonIndexed();
    copy.applyMatrix4(at);
    if (colour !== undefined) {
      const { r, g, b } = new Color(colour);
      const count = copy.getAttribute('position').count;
      const colours = Float32Array.from({ length: count * 3 }, (_, i) => [r, g, b][i % 3] ?? 0);
      copy.setAttribute('color', new BufferAttribute(colours, 3));
    }
    return copy;
  });
  const [whole] = tileGeometry(mergeGeometries(copies), 12, Infinity);
  if (whole === undefined) throw new Error('nothing was merged');
  return whole;
}

/** Every triangle's corners, one after another. */
function drawn(geometry: BufferGeometry, name: string): number[] {
  const attribute = geometry.getAttribute(name);
  return Array.from(geometry.index?.array ?? []).flatMap((corner) =>
    [0, 1, 2].slice(0, attribute.itemSize).map((k) => attribute.getComponent(corner, k)),
  );
}

it.each([true, false])('draws the same as merging copies, coloured: %s', (coloured) => {
  const list = street(coloured);
  const had = theLongWay(list);
  const has = weldPlaced(list);
  expect(Object.keys(has.attributes).sort()).toEqual(Object.keys(had.attributes).sort());
  expect(has.index?.count).toBe(had.index?.count);
  expect(has.getAttribute('position').count).toBe(had.getAttribute('position').count);
  for (const name of Object.keys(had.attributes)) {
    const before = drawn(had, name);
    const off = drawn(has, name).map((value, i) => Math.abs(value - (before[i] ?? NaN)));
    /* A normal is kept in a byte: at the very worst it is one of them out. */
    expect(Math.max(...off), name).toBeLessThan(name === 'normal' ? 1.01 / 127 : 1e-5);
  }
  expect(has.userData).toEqual(had.userData);
});

it('leaves a shape it has placed as it was', () => {
  const [box] = SHAPES;
  const before = box?.getAttribute('position').array.slice();
  weldPlaced(street(true));
  expect(box?.getAttribute('position').array).toEqual(before);
});

it('says so when two shapes cannot go into one', () => {
  const bare = new BoxGeometry(1, 1, 1).deleteAttribute('uv');
  const at = new Matrix4();
  expect(() =>
    weldPlaced([
      { geometry: SHAPES[0] ?? bare, at },
      { geometry: bare, at },
    ]),
  ).toThrow();
});
