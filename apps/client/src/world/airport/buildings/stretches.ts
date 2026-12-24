/**
 * A long structure cut across its length, so that only the stretches in the
 * picture are drawn: a belt of trees two and a half kilometres long was drawn
 * whole for the forty metres of it he could see.
 */

import { BufferAttribute, BufferGeometry } from 'three';

/** One slot's triangles in stretches, cut at these places along x. A triangle goes where its middle is. */
export function inStretches(whole: BufferGeometry, cuts: readonly number[]): BufferGeometry[] {
  const position = whole.getAttribute('position');
  const lists: number[][] = Array.from({ length: cuts.length + 1 }, () => []);
  for (let i = 0; i < position.count; i += 3) {
    const middle = (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3;
    const stretch = cuts.filter((cut) => middle >= cut).length;
    lists[stretch]?.push(i, i + 1, i + 2);
  }
  const out: BufferGeometry[] = [];
  for (const list of lists) {
    if (list.length === 0) continue;
    const g = new BufferGeometry();
    for (const [name, attribute] of Object.entries(whole.attributes)) {
      const size = attribute.itemSize;
      const values = new Float32Array(list.length * size);
      list.forEach((from, to) => {
        for (let k = 0; k < size; k += 1) values[to * size + k] = attribute.getComponent(from, k);
      });
      g.setAttribute(name, new BufferAttribute(values, size));
    }
    out.push(g);
  }
  whole.dispose();
  return out;
}
