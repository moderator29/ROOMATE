/** One painted part as a mesh of its own, for a thing small enough to be held. */

import { Matrix4, Mesh } from 'three';
import type { Piece } from '../props/food/piece.ts';
import { paintedMaterialFor } from '../props/materials.ts';
import { paintParts, placeParts, type Part } from '../props/shapes.tsx';

const HERE = new Matrix4();

/** One part as a mesh of its own, painted as the game paints a prop. */
export function meshOf(part: Part): Mesh {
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

/** A piece of the food shelf's kind, as a mesh. */
export const pieceMesh = (piece: Piece): Mesh => meshOf(partOf(piece));
