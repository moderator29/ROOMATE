/**
 * One room of a home on the kit, as parts: its own faces of its walls in its
 * own treatment, the linings of its doorways, its ceiling and its beams.
 */

import { Matrix4 } from 'three';
import {
  INTERIOR_KIT,
  WALL_TREATMENTS,
  type HomeShell,
  type InteriorObjectDef,
  type InteriorRoomDef,
  type WallFace,
} from '@roomate/content';
import { box, placeParts, type Part, type PlacedPart } from '../props/shapes.tsx';
import { wallRuns, windowHoles, type WallHeights } from '../wallRuns.ts';

const NONE_CUT: ReadonlySet<string> = new Set();

export const heightsOf = (shell: HomeShell, room?: InteriorRoomDef): WallHeights => ({
  full: room?.ceiling ?? shell.ceiling,
  low: INTERIOR_KIT.halfWall,
  doorHead: INTERIOR_KIT.doorHead,
});

/** One face of a wall, in its treatment, with its doorways and windows cut through it. */
export function faceParts(
  face: WallFace,
  objects: readonly InteriorObjectDef[],
  heights: WallHeights,
): PlacedPart[] {
  const finish = WALL_TREATMENTS[face.treatment];
  const { wall } = face;
  const holes = windowHoles([wall], objects, NONE_CUT);
  const placed: PlacedPart[] = [];
  for (const run of wallRuns(wall, false, holes, heights)) {
    const [low, high] = run.band ?? [0, run.height];
    const parts: Part[] = [
      box(finish.colour, [0, (low + high) / 2, 0], [run.length, high - low, run.thickness], {
        surface: finish.surface,
      }),
    ];
    const { skirting } = finish;
    if (skirting !== undefined && low === 0 && face.room !== null) {
      parts.push(
        box(
          skirting.colour,
          [0, skirting.height / 2, 0],
          [run.length, skirting.height, run.thickness + skirting.proud * 2],
        ),
      );
    }
    placed.push(
      ...placeParts(
        parts,
        new Matrix4().makeRotationY(run.angle).setPosition(run.centre[0], 0, run.centre[1]),
      ),
    );
  }
  placed.push(...linings(face, heights));
  return placed;
}

/** A jamb each side and a head over every doorway in this face. */
function linings(face: WallFace, heights: WallHeights): PlacedPart[] {
  if (face.room === null) return [];
  const { wall } = face;
  const { lining } = WALL_TREATMENTS[face.treatment];
  const { width: a, proud } = INTERIOR_KIT.architrave;
  const dx = wall.to[0] - wall.from[0];
  const dz = wall.to[1] - wall.from[1];
  const length = Math.hypot(dx, dz);
  /*
   * Proud on its own room's side and flush with the wall's middle on the
   * other: lined right through, two rooms' linings would lie in one plane
   * and flicker through each other along the jamb.
   */
  const deep = wall.thickness + proud;
  const outward = Math.sign(face.side * (Math.abs(dx) > Math.abs(dz) ? dx : -dz)) || 1;
  const mid = (outward * proud) / 2;
  const parts = (wall.openings ?? []).flatMap((opening): Part[] => {
    const start = Math.max(0, opening.at - opening.width / 2) - length / 2;
    const end = Math.min(length, opening.at + opening.width / 2) - length / 2;
    const head = opening.head ?? heights.doorHead;
    if (end - start < 0.3) return [];
    return [
      box(lining, [start + a / 2, head / 2, mid], [a, head, deep]),
      box(lining, [end - a / 2, head / 2, mid], [a, head, deep]),
      box(lining, [(start + end) / 2, head - a / 2, mid], [end - start, a, deep]),
    ];
  });
  return placeParts(
    parts,
    new Matrix4()
      .makeRotationY(Math.atan2(-dz, dx))
      .setPosition((wall.from[0] + wall.to[0]) / 2, 0, (wall.from[1] + wall.to[1]) / 2),
  );
}

/** The ceiling over one room and the timber that carries it. Outdoors has neither. */
export function ceilingParts(room: InteriorRoomDef, shell: HomeShell): PlacedPart[] {
  const w = room.x[1] - room.x[0];
  const d = room.z[1] - room.z[0];
  const cx = room.x[0] + w / 2;
  const cz = room.z[0] + d / 2;
  const top = room.ceiling ?? shell.ceiling;
  const parts: Part[] = [
    box(shell.ceilingColour, [cx, top + 0.05, cz], [w, 0.1, d], { surface: 'plaster' }),
  ];
  const { beams } = shell;
  if (beams !== undefined) {
    /* On one grid for the whole home, so a beam runs on through a wall. */
    const first = Math.ceil((room.x[0] + beams.width) / beams.pitch) * beams.pitch;
    for (let x = first; x < room.x[1] - beams.width / 2; x += beams.pitch) {
      parts.push(
        box(beams.colour, [x, top - beams.depth / 2, cz], [beams.width, beams.depth, d], {
          surface: 'timber',
        }),
      );
    }
  }
  return placeParts(parts, new Matrix4());
}
