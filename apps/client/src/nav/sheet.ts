/**
 * A place painted once, flat and north up, for the mini map to turn and slide.
 *
 * A street is painted by the city map's own ground and roofs (`map/draw`),
 * looked at from straight above so the picture can be turned: the same snow,
 * roofs, shadows and lamplight as the big map seen close. A room is its own floor plan, in
 * the same colours. Painting costs milliseconds and moving the picture costs
 * one `drawImage`, so it is painted when the place or the light changes and
 * never as the player walks.
 */

import { MINI_MAP, blocksWalking, interiorAt, standSpots, MOVEMENT } from '@roomate/content';
import { cityPointOf, guideSolids } from '@roomate/sim';
import { cityDrawing } from '../map/draw/city.ts';
import type { MapPalette } from '../map/draw/colours.ts';
import { paintGround } from '../map/draw/paintGround.ts';
import { paintSolids } from '../map/draw/paintSolids.ts';
import { plainFrame, projectorOf } from '../map/draw/projection.ts';
import { REGISTRY } from '../map/registry.ts';
import { GUIDED_AREAS, guideArea } from './areas.ts';

export interface GroundSheet {
  readonly picture: HTMLCanvasElement;
  /** Where the picture lies, in the place's own metres. */
  readonly minX: number;
  readonly minZ: number;
  readonly width: number;
  readonly depth: number;
}

function paintRoom(ctx: CanvasRenderingContext2D, place: string, palette: MapPalette): void {
  const interior = interiorAt(place);
  if (interior === null) return;
  const { tokens } = palette;
  for (const room of interior.rooms) {
    ctx.fillStyle = room.floor === 'tile' ? tokens.area.yard : tokens.area.plot;
    ctx.fillRect(room.x[0], room.z[0], room.x[1] - room.x[0], room.z[1] - room.z[0]);
  }
  const spots = standSpots(interior.objects);
  ctx.fillStyle = tokens.kerb;
  for (const object of interior.objects) {
    if (!blocksWalking(object, spots, MOVEMENT.radius)) continue;
    ctx.save();
    ctx.translate(object.x, object.z);
    ctx.rotate((-object.rotation * Math.PI) / 180);
    ctx.beginPath();
    ctx.roundRect(-object.width / 2, -object.depth / 2, object.width, object.depth, 0.12);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Paints one place, `pxPerM` CSS pixels to a metre on a screen of `ratio`.
 * Null where there is no canvas or the guide has no such place.
 */
export function paintSheet(
  place: string,
  palette: MapPalette,
  pxPerM: number,
  ratio: number,
): GroundSheet | null {
  const area = guideArea(place);
  if (area === null) return null;
  const { arena } = area.solid;
  const street = GUIDED_AREAS.includes(place);
  const margin = street ? MINI_MAP.sheetMarginM : 0.5;
  const box = {
    minX: arena.minX - margin,
    maxX: arena.maxX + margin,
    minZ: arena.minZ - margin,
    maxZ: arena.maxZ + margin,
  };
  const width = box.maxX - box.minX;
  const depth = box.maxZ - box.minZ;
  const picture = document.createElement('canvas');
  picture.width = Math.round(width * pxPerM * ratio);
  picture.height = Math.round(depth * pxPerM * ratio);
  const ctx = picture.getContext('2d', { alpha: false });
  if (ctx === null) return null;
  ctx.scale(ratio, ratio);
  const sheet = { picture, minX: box.minX, minZ: box.minZ, width, depth };
  if (street) {
    const origin = cityPointOf(REGISTRY.places, place);
    const frame = plainFrame(width * pxPerM, depth * pxPerM);
    const seen = projectorOf(
      {
        cx: origin.x + (box.minX + box.maxX) / 2,
        cz: origin.z + (box.minZ + box.maxZ) / 2,
        scale: pxPerM,
        bearing: 0,
        tilt: 0,
      },
      frame,
    );
    const drawing = cityDrawing();
    paintGround(ctx, seen, frame, drawing, palette);
    paintSolids(ctx, seen, frame, drawing, palette);
    return sheet;
  }
  ctx.fillStyle = palette.tokens.land;
  ctx.fillRect(0, 0, width * pxPerM, depth * pxPerM);
  ctx.scale(pxPerM, pxPerM);
  ctx.translate(-box.minX, -box.minZ);
  paintRoom(ctx, place, palette);
  /* The walls last, from the boxes he is stopped by: furniture is under them. */
  const walls = interiorAt(place)?.walls.length ?? 0;
  if (walls > 0) {
    ctx.fillStyle = palette.tokens.label;
    for (const solid of guideSolids(area).boxes) {
      const thin = Math.min(solid.maxX - solid.minX, solid.maxZ - solid.minZ);
      if (thin > 0.26) continue;
      ctx.fillRect(solid.minX, solid.minZ, solid.maxX - solid.minX, solid.maxZ - solid.minZ);
    }
  }
  return sheet;
}
