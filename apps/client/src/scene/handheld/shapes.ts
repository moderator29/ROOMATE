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
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import {
  BOTTLE_FULL,
  BOTTLE_INSIDE,
  HANDHELD_PROPS,
  MUG,
  MUG_FULL,
  SANDWICH,
  SPLASH,
  WATER_LOOK,
  WET_LIP,
  type HandheldPropId,
} from '@roomate/content';
import { foodParts, type FoodKind } from '../props/food/index.ts';
import { strand, turned } from '../props/food/form.ts';
import { glass, gloss, matte, type Piece } from '../props/food/piece.ts';
import { liquid } from './liquid.ts';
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
function drops(
  from: readonly [number, number, number],
  colour: string = SPLASH.colour,
): { root: Group; fly(since: number): void } {
  const root = new Group();
  const shape = new SphereGeometry(1, 8, 6);
  const made = SPLASH.throws.map(() => {
    const drop = pieceMesh(gloss(colour, shape));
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
  /* All of the shop's bottle but its water, which here has to be drunk. */
  const [, ...rest] = foodParts('food-water-bottle' satisfies FoodKind, tall).map(meshOf);
  const cap = rest[1];
  const water = liquid(BOTTLE_INSIDE, WATER_LOOK);
  const spilt = drops(HANDHELD_PROPS['water-bottle'].mouth?.point ?? [0, tall, 0]);
  const root = group(water.mesh, ...rest, spilt.root);
  const drip = pieceMesh(gloss(WATER_LOOK.surface, new SphereGeometry(WET_LIP.radiusM, 10, 8)));
  drip.castShadow = false;
  return {
    root,
    drip,
    set: ({ level, open, splash, seconds }: PropState) => {
      spilt.fly(splash);
      water.fill(level * BOTTLE_FULL, seconds);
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

const lean = new Vector3();

/**
 * Steam off a hot drink: two wisps that stand straight up in the world
 * however the mug is tipped, thin out as it cools, sway a little, and lie
 * over the far rim while he blows across it.
 */
function steam(top: number): { root: Group; rise(state: PropState): void } {
  const root = new Group();
  const wisps = MUG.steam.wisps.map(([x, z, tall]) => {
    const wisp = pieceMesh(
      glass(
        MUG.steam.colour,
        strand(
          [
            [0, 0, 0],
            [0.006, tall * 0.35, 0.002],
            [-0.005, tall * 0.7, -0.003],
            [0.003, tall, 0],
          ],
          MUG.steam.thickM,
          10,
        ),
      ),
    );
    wisp.castShadow = false;
    wisp.position.set(x, 0, z);
    root.add(wisp);
    return wisp;
  });
  root.position.y = top;
  return {
    root,
    rise: ({ smoke, blow, seconds, ahead }) => {
      const holder = root.parent;
      root.visible = smoke > 0.02;
      if (holder === null || !root.visible) return;
      /* Upright in the world, then pushed over the way he faces by his breath. */
      worldBack.copy(holder.quaternion).invert();
      lean.set(ahead.z, 0, -ahead.x);
      root.quaternion.setFromAxisAngle(lean, blow * MUG.steam.blownRadians).premultiply(worldBack);
      wisps.forEach((wisp, i) => {
        const sway = Math.sin(seconds * MUG.steam.swayPerSecond + i * 2.1);
        wisp.rotation.set(sway * 0.12, seconds * 0.6 + i, sway * 0.1);
        wisp.scale.set(1, smoke * (0.85 + 0.15 * sway), 1);
      });
    },
  };
}

/**
 * A mug of tea: a turned stoneware body with a real hollow, a handle out
 * of its front (its own +z, away from the palm that wraps it), the tea a
 * disc that sinks as he drinks.
 */
function mug(): PropView {
  const [wide, tall] = HANDHELD_PROPS.mug.size;
  const r = wide / 2;
  const wall = MUG.wallM;
  const body = pieceMesh(
    gloss(
      MUG.glaze,
      turned(
        [
          [0, 0],
          [r - 0.006, 0],
          [r - 0.002, 0.004],
          [r, 0.012],
          [r, tall - 0.003],
          [r - wall / 2, tall],
          [r - wall, tall - 0.003],
          [r - wall, wall + 0.004],
          [0, wall + 0.004],
        ],
        28,
      ),
    ),
  );
  const handle = pieceMesh(
    gloss(
      MUG.glaze,
      strand(
        [
          [0, tall * 0.8, r - 0.004],
          [0, tall * 0.82, r + 0.02],
          [0, tall * 0.5, r + 0.03],
          [0, tall * 0.22, r + 0.02],
          [0, tall * 0.24, r - 0.004],
        ],
        MUG.handleM,
        20,
        8,
      ),
    ),
  );
  const inside = r - wall - 0.0005;
  const floor = wall + 0.005;
  const tea = liquid(
    [
      [floor, inside],
      [tall - 0.001, inside],
    ],
    MUG.tea,
  );
  const vapour = steam(tall);
  const spilt = drops([0, tall, 0], MUG.tea.colour);
  return {
    root: group(body, handle, tea.mesh, vapour.root, spilt.root),
    set: (state: PropState) => {
      tea.fill(state.level * MUG_FULL, state.seconds);
      vapour.rise(state);
      spilt.fly(state.splash);
    },
  };
}

/**
 * A sandwich's outline from above with `bites` taken out of its front
 * (+z) edge: a rounded slab whose front is whatever the bites have left.
 * Returned as x and z pairs, anticlockwise.
 */
function bitten(bites: number, out: number): [number, number][] {
  const halfWide = SANDWICH.wideM / 2 + out;
  const back = -SANDWICH.longM / 2 - out;
  const front = SANDWICH.longM / 2 + out;
  const corner = SANDWICH.cornerM;
  const taken = SANDWICH.bites.slice(0, bites);
  /* How far forward the food still goes at `x`: the front edge, or the back of a bite. */
  const edge = (x: number): number => {
    const round = Math.max(0, Math.abs(x) - (halfWide - corner));
    let z = front - (corner - Math.sqrt(Math.max(0, corner * corner - round * round)));
    for (const { acrossM, deepM, radiusM } of taken) {
      const off = x - acrossM;
      const reach = radiusM + out;
      if (Math.abs(off) >= reach) continue;
      /* A bite is a circle whose back is `deepM` in from the front edge. */
      z = Math.min(z, SANDWICH.longM / 2 - deepM + radiusM - Math.sqrt(reach * reach - off * off));
    }
    return z;
  };
  const points: [number, number][] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i += 1) {
    const x = halfWide - (2 * halfWide * i) / steps;
    points.push([x, edge(x)]);
  }
  points.push([-halfWide, back + corner], [-halfWide + corner, back]);
  points.push([halfWide - corner, back], [halfWide, back + corner]);
  return points;
}

/** One layer of the sandwich, `bites` gone, lying from `from` up. */
function layer(bites: number, from: number, thick: number, out: number, colour: string): Mesh {
  const outline = new Shape();
  bitten(bites, out).forEach(([x, z], i) => {
    /* Drawn in x and -z, then laid down: an extrusion grows along its own z. */
    if (i === 0) outline.moveTo(x, -z);
    else outline.lineTo(x, -z);
  });
  const shape = new ExtrudeGeometry(outline, { depth: thick, bevelEnabled: false, steps: 1 });
  shape.rotateX(-Math.PI / 2).translate(0, from, 0);
  return pieceMesh(matte(colour, shape));
}

/**
 * A sandwich: bread, leaf, cheese, ham, bread (`SANDWICH`), built once for
 * every number of bites so each bite swaps the whole thing for one with a
 * tooth-shaped piece more gone, through every layer.
 */
function sandwich(): PropView {
  const most = SANDWICH.bites.length;
  const states = Array.from({ length: most + 1 }, (_, bites) => {
    let from = 0;
    const whole = new Group();
    for (const { thickM, outM, colour } of SANDWICH.layers) {
      whole.add(layer(bites, from, thickM, outM, colour));
      from += thickM;
    }
    whole.visible = bites === 0;
    return whole;
  });
  return {
    root: group(...states),
    set: ({ bites }: PropState) => {
      states.forEach((whole, i) => {
        whole.visible = i === Math.min(most, bites);
      });
    },
  };
}

const BUILDERS: Readonly<Partial<Record<HandheldPropId, () => PropView>>> = {
  'water-bottle': waterBottle,
  'bottle-cap': bottleCap,
  mug,
  sandwich,
};

/** One everyday thing, ready to place. A thing with no shape yet is an empty group. */
export function buildProp(prop: HandheldPropId): PropView {
  return BUILDERS[prop]?.() ?? { root: new Group(), set: () => undefined };
}
