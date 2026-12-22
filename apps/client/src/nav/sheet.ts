/**
 * A place painted once, flat and north up, for the mini map to turn and slide.
 *
 * A street is painted by the map's own painter (`map/draw`), so a street on
 * the mini map is the street on the big one. A room is its own floor plan, in
 * the same colours. Painting costs milliseconds and moving the picture costs
 * one `drawImage`, so it is painted when the place or the light changes and
 * never as the player walks.
 */

import { MINI_MAP, blocksWalking, interiorAt, standSpots, MOVEMENT } from '@roomate/content';
import { cityPointOf, guideSolids } from '@roomate/sim';
import { cityDrawing } from '../map/draw/city.ts';
import type { MapPalette } from '../map/draw/colours.ts';
import { paintFlat } from '../map/draw/paintFlat.ts';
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

/** Paints one place. Null where there is no canvas or the guide has no such place. */
export function paintSheet(place: string, palette: MapPalette, pxPerM: number): GroundSheet | null {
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
  picture.width = Math.round(width * pxPerM);
  picture.height = Math.round(depth * pxPerM);
  const ctx = picture.getContext('2d', { alpha: false });
  if (ctx === null) return null;
  const sheet = { picture, minX: box.minX, minZ: box.minZ, width, depth };
  if (street) {
    const origin = cityPointOf(REGISTRY.places, place);
    paintFlat(ctx, {
      box: {
        minX: box.minX + origin.x,
        maxX: box.maxX + origin.x,
        minZ: box.minZ + origin.z,
        maxZ: box.maxZ + origin.z,
      },
      pxPerMetre: pxPerM,
      palette,
      drawing: cityDrawing(),
      calm: true,
    });
    return sheet;
  }
  ctx.fillStyle = palette.tokens.land;
  ctx.fillRect(0, 0, picture.width, picture.height);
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
