/**
 * A street tree in winter: a trunk that forks into limbs, boughs and twigs,
 * bare, with snow lying along whatever leans. Grown by rule from one seed, so
 * every tree on the street is the same two geometries; each stands turned its
 * own way. The leafed tree (`StreetFurniture`, summer) stays as it was.
 */

import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STREET_KIT } from '@roomate/content';
import { hash2 } from '../districts/noise.ts';

export interface BareTree {
  readonly bark: BufferGeometry;
  readonly snow: BufferGeometry;
}

const UP = new Vector3(0, 1, 0);

/** How many forks from the trunk to a twig, near and far. */
const FORKS = { near: 4, far: 3 } as const;
/** Limbs at each fork, trunk first. */
const SPLIT = [5, 3, 3, 2] as const;

export function bareTree(level: 'near' | 'far'): BareTree {
  const { trunkHeight, trunkRadius, crown, crownHeight } = STREET_KIT.tree;
  const bark: BufferGeometry[] = [];
  const snow: BufferGeometry[] = [];
  const sides = level === 'near' ? 6 : 4;
  const piece = (
    from: Vector3,
    way: Vector3,
    length: number,
    base: number,
    tip: number,
    fork: number,
  ): void => {
    const turn = new Quaternion().setFromUnitVectors(UP, way);
    const place = new Matrix4().compose(from, turn, new Vector3(1, 1, 1));
    const round = Math.max(3, sides - fork);
    bark.push(
      new CylinderGeometry(tip, base, length, round, 1, true)
        .translate(0, length / 2, 0)
        .applyMatrix4(place)
        .toNonIndexed(),
    );
    /* Snow lies on what leans, and slides off what stands up. */
    if (fork === 0 || way.y > 0.86 || (level === 'far' && fork > 1) || fork > 3) return;
    const middle = from.clone().addScaledVector(way, length * 0.52);
    const side = new Vector3().crossVectors(way, UP).normalize();
    const top = new Vector3().crossVectors(side, way).normalize();
    const wide = Math.max(0.028, (base + tip) * 1.05);
    const lie = new Matrix4()
      .makeBasis(way, top, side)
      .setPosition(middle.addScaledVector(top, (base + tip) * 0.42));
    snow.push(new BoxGeometry(length * 0.86, wide * 0.62, wide).applyMatrix4(lie).toNonIndexed());
  };
  const grow = (
    from: Vector3,
    way: Vector3,
    length: number,
    base: number,
    fork: number,
    seed: number,
  ): void => {
    const tip = base * 0.66;
    piece(from, way, length, base, tip, fork);
    if (fork >= FORKS[level]) return;
    const end = from.clone().addScaledVector(way, length);
    const count = SPLIT[fork] ?? 2;
    const across = Math.abs(way.y) > 0.95 ? new Vector3(1, 0, 0) : UP;
    const u = new Vector3().crossVectors(way, across).normalize();
    const v = new Vector3().crossVectors(way, u).normalize();
    for (let k = 0; k < count; k += 1) {
      const r = (n: number): number => hash2(seed * 1.31 + k * 7.7 + n, seed * 0.57 + n * 3.1);
      const round = ((k + (r(1) - 0.5) * 0.7) / count) * Math.PI * 2;
      /* The first limb of every fork carries on upward: a tree has a leader. */
      const lean = (fork === 0 ? 0.75 : 0.62) * (k === 0 ? 0.35 : 0.8 + r(2) * 0.45);
      const next = way
        .clone()
        .multiplyScalar(Math.cos(lean))
        .addScaledVector(u, Math.sin(lean) * Math.cos(round))
        .addScaledVector(v, Math.sin(lean) * Math.sin(round));
      /* Twigs turn back up to the light. */
      next.y += 0.12 + fork * 0.05;
      next.normalize();
      /* Not all from the very end: some leave the limb lower down. */
      const start = end.clone().addScaledVector(way, -length * (k === 0 ? 0 : r(3) * 0.3));
      grow(
        start,
        next,
        length * ((fork === 0 ? 1.25 : 0.62) + r(4) * 0.18),
        tip * (k === 0 ? 0.92 : 0.72),
        fork + 1,
        seed * 1.7 + k + 1,
      );
    }
  };
  const reach = (crownHeight - trunkHeight + crown) * 0.42;
  /* The trunk is its own length; the first limbs are sized to the crown it had in leaf. */
  piece(new Vector3(0, 0, 0), UP, trunkHeight, trunkRadius * 1.35, trunkRadius, 0);
  const crownBase = new Vector3(0, trunkHeight * 0.96, 0);
  grow(crownBase, UP, reach * 0.55, trunkRadius, 0, 3);
  const merge = (list: BufferGeometry[]): BufferGeometry => {
    const merged = mergeGeometries(list);
    for (const g of list) g.dispose();
    return merged;
  };
  return { bark: merge(bark), snow: merge(snow) };
}
