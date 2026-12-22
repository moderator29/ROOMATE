/**
 * What is left of a breakfast on the road: loops of cereal poured out of the
 * box, the bowl upside down with its spoon and milk, and the milky paw prints
 * of whoever walked off through it. Set pieces for a still, not props.
 */

import {
  CircleGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Euler,
  ShapeGeometry,
  Shape,
  TorusGeometry,
  Vector3,
} from 'three';
import { dice } from '../../scene/props/food/form.ts';
import { bowl } from './bowl.ts';

/** Dropped a second ago: the street's snow has not had time to settle on it. */
function fresh(root: Group): Group {
  root.traverse((node) => {
    if (node instanceof Mesh)
      (node.material as MeshStandardMaterial).userData['roomateSnow'] = true;
  });
  return root;
}

/** From where it starts, how far it runs: across and along, metres. */
export type Reach = readonly [number, number];

const LOOPS = 420;
/** Just clear of the painted road. */
const LIFT = 0.006;

const milk = (): MeshStandardMaterial =>
  new MeshStandardMaterial({ color: '#fffaf0', roughness: 0.18 });

/** Thickest where it left the box, thinning out as it ran. */
export function cerealSpill([dx, dz]: Reach): Group {
  const roll = dice(41);
  const ring = new TorusGeometry(0.0088, 0.0042, 8, 16).rotateX(Math.PI / 2);
  const long = Math.hypot(dx, dz) || 1;
  const [ax, az] = [dx / long, dz / long];
  const spot = new Vector3();
  const turn = new Quaternion();
  const one = new Vector3(1, 1, 1);
  const group = new Group();
  for (const color of ['#e9a23b', '#f0b95a', '#d98a2b']) {
    const loops = new InstancedMesh(
      ring,
      new MeshStandardMaterial({ color, roughness: 0.8 }),
      LOOPS / 3,
    );
    for (let i = 0; i < loops.count; i += 1) {
      const far = roll() ** 1.9;
      const side = (roll() + roll() + roll() - 1.5) * (0.13 + far * 0.2);
      const heap = Math.max(0, 1 - far * 5) * roll() * 0.035;
      spot.set(ax * far * long - az * side, LIFT + 0.004 + heap, az * far * long + ax * side);
      turn.setFromEuler(new Euler((roll() - 0.5) * 0.9, roll() * 3, (roll() - 0.5) * 0.9));
      loops.setMatrixAt(i, new Matrix4().compose(spot, turn, one));
    }
    group.add(loops);
  }
  return fresh(group);
}

/** The bowl on its face, the spoon thrown clear, and the milk it held. */
export function bowlDropped(): Group {
  const dish = bowl();
  /* The dish and its rim, then the spoon: what was in it is on the road. */
  const [body, rim, , ...rest] = dish.children;
  const over = new Group();
  if (body !== undefined) over.add(body);
  if (rim !== undefined) over.add(rim);
  over.rotation.set(Math.PI - 0.16, 0, 0.1);
  over.position.y = 0.066;
  const spoon = new Group();
  spoon.add(...rest.slice(-2));
  spoon.rotation.set(-0.62, 0.5, -0.5);
  spoon.position.set(0.13, 0.002, 0.03);
  const pool = new CircleGeometry(0.15, 72);
  const rimAt = pool.getAttribute('position');
  for (let i = 1; i < rimAt.count; i += 1) {
    const [x, y] = [rimAt.getX(i), rimAt.getY(i)];
    const a = Math.atan2(y, x);
    const swell = 0.8 + 0.2 * Math.sin(a * 3 + 1) + 0.13 * Math.sin(a * 5) + 0.35 * Math.cos(a - 5);
    rimAt.setXY(i, x * swell, y * swell);
  }
  const wet = new Mesh(pool.rotateX(-Math.PI / 2), milk());
  wet.position.y = LIFT;
  return fresh(new Group().add(wet, over, spoon));
}

/** A raccoon's bare print: a pad and five long toes, a paw's length ahead of the last. */
function print(): ShapeGeometry {
  const pad = new Shape().absellipse(0, 0, 0.04, 0.05, 0, Math.PI * 2);
  const toes = [-2, -1, 0, 1, 2].map((n) =>
    new Shape().absellipse(
      n * 0.021,
      0.083 - Math.abs(n) * 0.012,
      0.0088,
      0.024,
      0,
      Math.PI * 2,
      false,
      -n * 0.2,
    ),
  );
  return new ShapeGeometry([pad, ...toes], 18).rotateX(-Math.PI / 2).scale(1.4, 1, 1.4);
}

const STRIDE = 0.26;

/** One line of them, left and right, smaller as the milk runs out. */
export function pawPrints([dx, dz]: Reach): Group {
  const long = Math.hypot(dx, dz);
  const shape = print();
  const wet = milk();
  const group = new Group();
  for (let i = 0; i * STRIDE < long; i += 1) {
    const mark = new Mesh(shape, wet);
    mark.scale.setScalar(1 - (0.25 * i * STRIDE) / long);
    const side = i % 2 === 0 ? 0.075 : -0.075;
    mark.position.set(
      (dx / long) * i * STRIDE - (dz / long) * side,
      LIFT + 0.001,
      (dz / long) * i * STRIDE + (dx / long) * side,
    );
    /* The toes point down -Z before the turn. */
    mark.rotation.y = Math.atan2(-dx, -dz);
    group.add(mark);
  }
  return fresh(group);
}
