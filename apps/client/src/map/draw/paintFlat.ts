/**
 * The city straight down, north up, for the corner mini map: the same ground
 * the big map paints, with each building as its footprint and no walls.
 *
 * Paint one box of the city once into a canvas of your own, then turn and
 * slide that picture. A view with no bearing and no tilt is a plain scale, so
 * city point (x, z) lands at ((x - minX) * pxPerMetre, (z - minZ) * pxPerMetre).
 */

import { mix, type MapPalette } from './colours.ts';
import { onGround, onScreen, paintGround } from './paintGround.ts';
import { plainFrame, projectorOf } from './projection.ts';
import type { Box } from './shapes.ts';
import type { CityDrawing, DrawnSolid } from './types.ts';

export interface FlatOptions {
  /** The part of the city to paint, in city metres. */
  readonly box: Box;
  readonly pxPerMetre: number;
  readonly palette: MapPalette;
  readonly drawing: CityDrawing;
  /**
   * For a square about 100 px across: blocks in one quiet colour, the places
   * a player can use in their district's own, and nothing else on them.
   */
  readonly calm?: boolean;
}

/** The ink of a flat footprint: its own wall by day, or the pale of a sketch. */
function footprintColour(
  solid: DrawnSolid,
  palette: MapPalette,
  accent: string,
  calm: boolean,
): string {
  if (solid.state === 'planned') return mix(palette.tokens.paperRoof, accent, 0.18);
  if (calm)
    return solid.place === null
      ? palette.tokens.kerb
      : mix(accent, '#ffffff', 0.12 + palette.light.night * 0.1);
  return palette.lit(solid.base > 0 ? solid.roof : solid.wall, 1.06);
}

export function paintFlat(ctx: CanvasRenderingContext2D, options: FlatOptions): void {
  const { box, pxPerMetre, palette, calm = false } = options;
  const drawing: CityDrawing = calm
    ? {
        ...options.drawing,
        rails: [],
        /* A tower stands on the block already drawn under it. */
        solids: options.drawing.solids.filter(
          (solid) => solid.base === 0 && solid.face !== 'glass',
        ),
      }
    : options.drawing;
  const frame = plainFrame((box.maxX - box.minX) * pxPerMetre, (box.maxZ - box.minZ) * pxPerMetre);
  const p = projectorOf(
    {
      cx: (box.minX + box.maxX) / 2,
      cz: (box.minZ + box.maxZ) / 2,
      scale: pxPerMetre,
      bearing: 0,
      tilt: 0,
    },
    frame,
  );
  paintGround(ctx, p, frame, drawing, palette);
  const accents = new Map(drawing.districts.map((district) => [district.id, district.accent]));
  onGround(ctx, p, () => {
    for (const solid of [...drawing.solids].sort((a, b) => a.base - b.base)) {
      const reach = Math.max(solid.width, solid.depth) * pxPerMetre;
      if (!onScreen(p, frame, [solid], reach)) continue;
      ctx.save();
      ctx.translate(solid.x, solid.z);
      ctx.rotate(-solid.out);
      ctx.fillStyle = footprintColour(
        solid,
        palette,
        accents.get(solid.district ?? '') ?? palette.tokens.kerb,
        calm,
      );
      ctx.fillRect(-solid.width / 2, -solid.depth / 2, solid.width, solid.depth);
      if (calm && solid.place === null) {
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = palette.tokens.shadow;
      ctx.lineWidth = Math.max(0.35, 0.8 / pxPerMetre);
      ctx.strokeRect(-solid.width / 2, -solid.depth / 2, solid.width, solid.depth);
      ctx.restore();
    }
    for (const tree of drawing.trees) {
      if (!onScreen(p, frame, [tree], tree.r * pxPerMetre)) continue;
      ctx.beginPath();
      ctx.arc(tree.x, tree.z, tree.r * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = palette.tokens.tree;
      ctx.fill();
    }
  });
}
