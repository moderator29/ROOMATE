/**
 * The kitchen, built once and merged by finish: matte, gloss and metal are a
 * draw each. The gallery's own things stand on it (`KitchenSet.tsx`).
 */

import {
  BufferAttribute,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  MathUtils,
  Shape,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COOK_STANCE, PAN_JOINS, TOOL_SIZES } from '@roomate/content';
import { KNIFE } from './cookTools.ts';
import { KITCHEN, LOOK, boardPlace } from './look.ts';

type V3 = readonly [number, number, number];
type Finish = 'matte' | 'gloss' | 'metal';

/** The same shape in one flat colour, ready to be merged with others. */
export function painted(geometry: BufferGeometry, colour: string): BufferGeometry {
  const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
  const c = new Color(colour);
  const data = new Float32Array(flat.getAttribute('position').count * 3);
  for (let i = 0; i < data.length; i += 3) data.set([c.r, c.g, c.b], i);
  flat.setAttribute('color', new BufferAttribute(data, 3));
  return flat;
}

function box(colour: string, at: V3, size: V3, edge = 0.012): BufferGeometry {
  const g = new RoundedBoxGeometry(size[0], size[1], size[2], 2, edge);
  g.translate(at[0], at[1], at[2]);
  return painted(g, colour);
}

/** The kitchen with its worktop at this height. */
export function kitchenShapes(top: number): Record<Finish, BufferGeometry> {
  const parts: Record<Finish, BufferGeometry[]> = { matte: [], gloss: [], metal: [] };
  const { near, far, left, right, wallZ, board, knife, pan } = KITCHEN;
  const deep = far - near;
  const wide = right - left;

  /* The wall over the tiles, and the shelf's plank and brackets. */
  parts.matte.push(box(LOOK.wall, [0, 2.6, wallZ - 0.06], [9, 2.4, 0.1], 0.005));
  parts.matte.push(box(LOOK.wood, [0.62, 1.34, wallZ + 0.13], [1.5, 0.035, 0.24]));
  parts.matte.push(box(LOOK.wood, [-1.75, 1.34, wallZ + 0.13], [1.1, 0.035, 0.24]));
  for (const x of [-2.1, -1.4, 0.05, 1.2]) {
    parts.metal.push(box(LOOK.brass, [x, 1.28, wallZ + 0.1], [0.018, 0.1, 0.16], 0.005));
  }

  /* The island: a pale honed stone top, which throws no lamp back, over dark cupboards with brass bars. */
  parts.matte.push(box(LOOK.top, [0, top - 0.02, (near + far) / 2], [wide, 0.04, deep], 0.012));
  parts.matte.push(
    box(
      LOOK.cupboard,
      [0, (top - 0.04) / 2 + 0.03, (near + far) / 2],
      [wide - 0.08, top - 0.1, deep - 0.08],
    ),
  );
  for (const x of [-0.51, -0.17, 0.17, 0.51]) {
    parts.matte.push(
      box(LOOK.panel, [x, top * 0.5 + 0.02, far - 0.035], [0.31, top - 0.18, 0.025], 0.012),
    );
    parts.metal.push(box(LOOK.brass, [x, top - 0.125, far - 0.01], [0.15, 0.014, 0.022], 0.006));
  }

  /* A tea towel over one bar, striped, a little off straight. */
  const towelX = -0.17;
  const hung = top - 0.27;
  parts.matte.push(box('#f3ead8', [towelX, hung, far + 0.012], [0.13, 0.3, 0.014], 0.006));
  for (const y of [-0.12, -0.095, 0.08]) {
    parts.matte.push(box(LOOK.rim, [towelX, hung + y, far + 0.0135], [0.131, 0.012, 0.014], 0.003));
  }

  /* The window's frame and sill. */
  for (const x of [-0.99, -0.52, -0.05]) {
    parts.matte.push(box('#f2ece0', [x, 1.72, wallZ + 0.02], [0.05, 0.84, 0.05], 0.01));
  }
  for (const y of [1.32, 2.12]) {
    parts.matte.push(box('#f2ece0', [-0.52, y, wallZ + 0.03], [1.04, 0.05, 0.08], 0.01));
  }

  /* The board, with its own feet and a hole to hang it by. */
  const wood = new RoundedBoxGeometry(board.wide, board.thick, board.long, 2, 0.012);
  wood.rotateY(-knife.ahead);
  const lies = boardPlace(near + COOK_STANCE.knifePast, board.along, 0);
  wood.translate(lies.x, top + board.thick / 2 + 0.006, lies.z);
  parts.matte.push(painted(wood, LOOK.board));

  /* The hob: black glass, a steel ring and the pan's rest. */
  parts.gloss.push(box(LOOK.hob, [pan.x, top + 0.006, pan.z], [0.5, 0.012, 0.42], 0.006));
  const ring = new TorusGeometry(0.1, 0.012, 8, 28);
  ring.rotateX(Math.PI / 2);
  ring.translate(pan.x, top + 0.022, pan.z);
  parts.metal.push(painted(ring, LOOK.iron));
  for (let i = 0; i < 4; i += 1) {
    const arm = new RoundedBoxGeometry(0.13, 0.012, 0.014, 1, 0.004);
    arm.translate(0.115, 0, 0);
    arm.rotateY((i * Math.PI) / 2 + Math.PI / 4);
    arm.translate(pan.x, top + 0.043, pan.z);
    parts.metal.push(painted(arm, LOOK.iron));
  }
  return {
    matte: mergeGeometries(parts.matte),
    gloss: mergeGeometries(parts.gloss),
    metal: mergeGeometries(parts.metal),
  };
}

/** An iron pan with a rolled lip, its handle back towards his left hip and rising as an iron one does. */
export function panShape(): BufferGeometry {
  const { radius: r, height: h, handleTo } = KITCHEN.pan;
  const { handleM, radiusM, rise } = TOOL_SIZES.pan;
  const side = [
    [0, 0],
    [r * 0.86, 0],
    [r * 0.95, h * 0.3],
    [r * 1.02, h],
    [r * 1.05, h + 0.004],
    [r * 1.03, h - 0.003],
    [r * 0.97, h * 0.4],
    [r * 0.88, 0.007],
    [0, 0.007],
  ].map(([x = 0, y = 0]) => new Vector2(x, y));
  const bowl = painted(new LatheGeometry(side, 44), LOOK.iron);
  const neck = new RoundedBoxGeometry(0.05, 0.014, 0.034, 2, 0.006);
  neck.translate(0.005, 0, 0);
  const grip = stick(handleM, radiusM);
  grip.rotateZ(-Math.PI / 2);
  const handle = mergeGeometries([painted(neck, LOOK.iron), painted(grip, LOOK.wood)]);
  handle.rotateZ(MathUtils.degToRad(rise)).translate(r * 1.05, h * PAN_JOINS, 0);
  const whole = mergeGeometries([bowl, handle]);
  return whole.rotateY(Math.PI / 2 - handleTo);
}

/** A rounded handle up +y, a little fuller in the middle. */
function stick(long: number, radius: number): BufferGeometry {
  const side = [
    [0, 0],
    [0.7, 0],
    [1, 0.03],
    [0.92, 0.3],
    [1, 0.6],
    [0.88, 0.97],
    [0, 1],
  ].map(([x = 0, y = 0]) => new Vector2(x * radius, y * long));
  return new LatheGeometry(side, 14);
}

export function plateShape(): BufferGeometry {
  const r = KITCHEN.plate.radius;
  const dish = new CylinderGeometry(r, r * 0.66, 0.02, 48);
  dish.translate(0, 0.01, 0);
  const well = new CylinderGeometry(r * 0.7, r * 0.7, 0.002, 40);
  well.translate(0, 0.0205, 0);
  const rim = new TorusGeometry(r * 0.985, 0.0045, 6, 48);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, 0.02, 0);
  return mergeGeometries([
    painted(dish, LOOK.plate),
    painted(well, LOOK.well),
    painted(rim, LOOK.rim),
  ]);
}

/** The knife as a paw takes it (`cookTools.ts`): the butt of its handle at the origin, its point up +y, its edge to +z. */
export function knifeShape(): BufferGeometry {
  const { handleM, radiusM, bladeM, deepM, thickM } = KNIFE;
  const spine = -radiusM * 0.6;
  const edge = deepM - radiusM;
  const outline = new Shape();
  outline.moveTo(spine, 0);
  outline.lineTo(edge, 0);
  outline.lineTo(edge, bladeM * 0.45);
  outline.quadraticCurveTo(edge * 0.9, bladeM * 0.85, spine, bladeM);
  outline.closePath();
  const blade = new ExtrudeGeometry(outline, { depth: thickM, bevelEnabled: false, steps: 1 });
  blade
    .translate(0, 0, -thickM / 2)
    .rotateY(-Math.PI / 2)
    .translate(0, handleM, 0);
  const bolster = new CylinderGeometry(radiusM * 0.8, radiusM, 0.014, 14);
  bolster.translate(0, handleM, 0);
  return mergeGeometries(
    [
      painted(stick(handleM, radiusM), LOOK.rim),
      painted(blade, LOOK.steel),
      painted(bolster, LOOK.brass),
    ].map((one) => {
      one.deleteAttribute('uv');
      return one;
    }),
  );
}

/** A wooden spoon or a pusher `long` metres, as a paw takes it: the butt at the origin, its working end up +y. */
export function stirrerShape(long: number, flat: boolean): BufferGeometry {
  const end = flat
    ? new RoundedBoxGeometry(0.07, 0.05, 0.012, 1, 0.005)
    : new CylinderGeometry(0.034, 0.03, 0.012, 18);
  if (!flat) end.scale(1, 1, 1.3);
  end.translate(0, flat ? 0.02 : 0.008, 0);
  const shaft = new CylinderGeometry(0.0095, 0.011, long - 0.01, 10);
  shaft.translate(0, long / 2 + 0.005, 0);
  return mergeGeometries([painted(end, '#b9804a'), painted(shaft, '#c48d55')])
    .rotateX(Math.PI)
    .translate(0, long, 0);
}

/** A two-step stool that has held heavier: its top at `tall`. */
export function stoolShape(tall: number): BufferGeometry {
  const parts = [box(LOOK.wood, [0, tall - 0.015, 0], [0.46, 0.03, 0.34], 0.008)];
  for (const x of [-0.19, 0.19])
    parts.push(
      box(LOOK.brass, [x, tall / 2 - 0.015, 0], [0.03, Math.max(0.02, tall - 0.03), 0.28], 0.006),
    );
  if (tall > 0.24) parts.push(box(LOOK.wood, [0, tall / 2, -0.24], [0.4, 0.025, 0.16], 0.008));
  return mergeGeometries(parts);
}
