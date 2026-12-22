/**
 * The everyday things, as shapes: each standing on its base with its
 * length up its own y, sized in metres (`HANDHELD_PROPS`).
 *
 * A thing the shop has a real model of is that model (`props/food`), taken
 * apart far enough that its parts can change: the water in the bottle is
 * its own mesh and falls as he drinks, the cap comes off. The rest are
 * built here from the same pieces the foods are (`food/form.ts`,
 * `food/piece.ts`) and painted by the same materials, so a mug in his paw
 * belongs to the same kitchen as the loaf on the counter.
 */

import {
  Group,
  Matrix4,
  Mesh,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import { HANDHELD_PROPS, SPLASH, type HandheldPropId } from '@roomate/content';
import { foodParts, type FoodKind } from '../props/food/index.ts';
import { turned } from '../props/food/form.ts';
import { gloss, matte, type Piece } from '../props/food/piece.ts';
import { paintedMaterialFor } from '../props/materials.ts';
import { paintParts, placeParts, type Part } from '../props/shapes.tsx';
import type { PropState, PropView } from './driver.ts';

const HERE = new Matrix4();

/** One part as a mesh of its own, painted as the game paints a prop. */
function meshOf(part: Part): Mesh {
  const [painted] = paintParts(placeParts([part], HERE));
  if (painted === undefined) return new Mesh();
  const mesh = new Mesh(painted.geometry, paintedMaterialFor(painted.surface, painted.opacity));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function partOf({ surface, colour, shape }: Piece): Part {
  return { shape: { form: 'made', geometry: shape }, colour, surface, at: [0, 0, 0] };
}

const pieceMesh = (piece: Piece): Mesh => meshOf(partOf(piece));

function group(...children: readonly Object3D[]): Group {
  const made = new Group();
  for (const child of children) made.add(child);
  return made;
}

const worldBack = new Quaternion();
const flown = new Vector3();
const UP = new Vector3(0, 1, 0);

/**
 * Drops thrown off a thing's end (`from`, its own frame): out and up, then
 * down as things fall, whichever way the thing is tipped (`SPLASH`). Each burst
 * replays from `PropState.splash`, seconds since it began.
 */
function drops(from: readonly [number, number, number]): { root: Group; fly(since: number): void } {
  const root = new Group();
  const shape = new SphereGeometry(1, 8, 6);
  const made = SPLASH.throws.map(() => {
    const drop = pieceMesh(gloss(SPLASH.colour, shape));
    drop.castShadow = false;
    root.add(drop);
    return drop;
  });
  return {
    root,
    fly: (since) => {
      const going = since >= 0 && since < SPLASH.seconds;
      root.visible = going;
      const holder = root.parent;
      if (!going || holder === null) return;
      /* Thrown in the world, drawn in the thing's own frame and at its own size. */
      worldBack.copy(holder.quaternion).invert();
      const size = Math.max(1e-6, holder.scale.y);
      /* Out the way its open end points, seen from above. */
      flown.set(0, 1, 0).applyQuaternion(holder.quaternion);
      const heading = Math.atan2(flown.x, flown.z);
      SPLASH.throws.forEach(([vx, vy, vz, radius], i) => {
        const drop = made[i];
        if (drop === undefined) return;
        flown
          .set(vx * since, vy * since - 0.5 * SPLASH.gravity * since * since, vz * since)
          .applyAxisAngle(UP, heading)
          .applyQuaternion(worldBack)
          .divideScalar(size);
        drop.position.set(from[0] + flown.x, from[1] + flown.y, from[2] + flown.z);
        drop.scale.setScalar((radius * (1 - (0.5 * since) / SPLASH.seconds)) / size);
      });
    },
  };
}

/**
 * The shop's bottle. Its maker hands back the water, the glass, the cap
 * and the label in that order (`food/firstWeek.ts`, `bottle`).
 */
function waterBottle(): PropView {
  const tall = HANDHELD_PROPS['water-bottle'].size[1];
  const [water, ...rest] = foodParts('food-water-bottle' satisfies FoodKind, tall).map(meshOf);
  const cap = rest[1];
  const spilt = drops(HANDHELD_PROPS['water-bottle'].mouth?.point ?? [0, tall, 0]);
  const root = group(...(water === undefined ? [] : [water]), ...rest, spilt.root);
  return {
    root,
    set: ({ level, open, splash }: PropState) => {
      spilt.fly(splash);
      if (water !== undefined) {
        water.scale.y = Math.max(0.02, level);
        water.visible = level > 0.02;
      }
      if (cap !== undefined) cap.visible = !open;
    },
  };
}

/** A screw cap on its own: the bottle's, in the other paw. */
function bottleCap(): PropView {
  const [, tall] = HANDHELD_PROPS['bottle-cap'].size;
  const r = 0.0175;
  const shape: BufferGeometry = turned(
    [
      [r - 0.002, 0],
      [r, 0.002],
      [r, tall - 0.003],
      [r - 0.003, tall],
      [0, tall],
    ],
    18,
  );
  return { root: group(pieceMesh(matte('#2f8fd0', shape))), set: () => undefined };
}

const BUILDERS: Readonly<Partial<Record<HandheldPropId, () => PropView>>> = {
  'water-bottle': waterBottle,
  'bottle-cap': bottleCap,
};

/** One everyday thing, ready to place. A thing with no shape yet is an empty group. */
export function buildProp(prop: HandheldPropId): PropView {
  return BUILDERS[prop]?.() ?? { root: new Group(), set: () => undefined };
}
