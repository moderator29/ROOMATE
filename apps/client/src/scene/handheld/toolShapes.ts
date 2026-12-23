/**
 * The tools a paw is led with (`HELD_TOOLS`): a chef's knife, a wooden spoon, a
 * frying pan. Each stands on the butt of its handle at its own origin, its
 * working end up its own +y, the side that goes down towards its own +z.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  MathUtils,
  Shape,
  SphereGeometry,
  Vector2,
  type Object3D,
} from 'three';
import { PAN_JOINS, TOOL_SIZES, type ToolId } from '@roomate/content';
import { gloss, matte } from '../props/food/piece.ts';
import { pieceMesh } from './pieceMesh.ts';

const STEEL = '#c9ced3';
const GRIP = '#3a2f2a';
const WOOD = '#c98f55';
const WOOD_DARK = '#a86f3b';
const IRON = '#34373c';

/** A rounded stick up +y, a little fuller in the middle. */
function handle(longM: number, radiusM: number): LatheGeometry {
  const at = (r: number, y: number): Vector2 => new Vector2(radiusM * r, longM * y);
  return new LatheGeometry(
    [at(0, 0), at(0.7, 0), at(1, 0.03), at(0.92, 0.3), at(1, 0.6), at(0.88, 0.97), at(0, 1)],
    14,
  );
}

function knife(): Object3D {
  const { handleM, radiusM, bladeM, deepM, thickM } = TOOL_SIZES.knife;
  const spine = -radiusM * 0.6;
  const edge = deepM - radiusM;
  /* The blade's outline: x down to the edge, y up to the point. */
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
  const bolster = new CylinderGeometry(radiusM * 0.8, radiusM, 0.012, 14);
  bolster.translate(0, handleM, 0);
  const root = new Group();
  root.add(
    pieceMesh(gloss(STEEL, blade)),
    pieceMesh(gloss(STEEL, bolster)),
    pieceMesh(matte(GRIP, handle(handleM, radiusM))),
  );
  for (const y of [0.28, 0.52, 0.76]) {
    const rivet = new CylinderGeometry(0.0028, 0.0028, radiusM * 2.02, 8);
    rivet.rotateZ(Math.PI / 2).translate(0, handleM * y, 0);
    root.add(pieceMesh(gloss(STEEL, rivet)));
  }
  return root;
}

function spoon(): Object3D {
  const { longM, radiusM, bowlM, bowlWideM } = TOOL_SIZES.spoon;
  const root = new Group();
  const bowl = new SphereGeometry(1, 18, 12);
  bowl.scale(bowlWideM / 2, bowlM / 2, 0.009).translate(0, longM - bowlM / 2, 0);
  /* The hollow, darker with use, a hair proud of the face it is worn into. */
  const hollow = new SphereGeometry(1, 16, 10);
  hollow.scale(bowlWideM / 2.7, bowlM / 2.6, 0.005).translate(0, longM - bowlM / 2, -0.0045);
  root.add(
    pieceMesh(matte(WOOD, handle(longM - bowlM * 0.8, radiusM))),
    pieceMesh(matte(WOOD, bowl)),
    pieceMesh(matte(WOOD_DARK, hollow)),
  );
  return root;
}

function pan(): Object3D {
  const { handleM, radiusM, acrossM, deepM, wallM, rise } = TOOL_SIZES.pan;
  const r = acrossM / 2;
  /* Turned about its own middle, open side up, then laid with its underside to +z. */
  const body = new LatheGeometry(
    [
      new Vector2(0, 0),
      new Vector2(r * 0.8, 0),
      new Vector2(r * 0.9, wallM),
      new Vector2(r, deepM),
      new Vector2(r - wallM, deepM),
      new Vector2(r * 0.88 - wallM, wallM * 2),
      new Vector2(0, wallM * 2),
    ],
    36,
  );
  body
    .rotateX(-Math.PI / 2)
    .translate(0, r, deepM * PAN_JOINS)
    .rotateX(-MathUtils.degToRad(rise))
    .translate(0, handleM, 0);
  const neck = new BoxGeometry(radiusM * 1.6, 0.03, radiusM);
  neck.translate(0, handleM, 0);
  const root = new Group();
  root.add(
    pieceMesh(gloss(IRON, body)),
    pieceMesh(gloss(STEEL, neck)),
    pieceMesh(matte(GRIP, handle(handleM, radiusM))),
  );
  return root;
}

const TOOL_BUILDERS: Readonly<Record<ToolId, () => Object3D>> = {
  'chef-knife': knife,
  'wooden-spoon': spoon,
  'fry-pan': pan,
};

export const buildTool = (tool: ToolId): Object3D => TOOL_BUILDERS[tool]();
