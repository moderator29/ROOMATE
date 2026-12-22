/**
 * The flat of the map: land, districts, water, roads and rail, in that order.
 *
 * Everything here is drawn in metres under one transform, so a road is as
 * wide as the road is, and leans with the view.
 */

import { fade, mix, type MapPalette } from './colours.ts';
import { RIVER_LINE, RIVER_WIDTH } from './land.ts';
import type { MapFrame, Projector } from './projection.ts';
import { screenX, screenY } from './projection.ts';
import type { CityDrawing, CityPoint, DrawnArea, DrawnRoad, RoadRank } from './types.ts';

type Ink = CanvasRenderingContext2D;

/** Draws in city metres until the callback returns. */
export function onGround(ctx: Ink, p: Projector, draw: () => void): void {
  ctx.save();
  ctx.transform(p.ax, p.ay, p.bx, p.by, p.ox, p.oy);
  draw();
  ctx.restore();
}

export function trace(ctx: Ink, points: readonly CityPoint[], close: boolean): void {
  points.forEach((point, k) => {
    if (k === 0) ctx.moveTo(point.x, point.z);
    else ctx.lineTo(point.x, point.z);
  });
  if (close) ctx.closePath();
}

/** Whether any of a shape could be on the screen. */
export function onScreen(
  p: Projector,
  frame: MapFrame,
  points: readonly CityPoint[],
  margin: number,
): boolean {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    const x = screenX(p, point.x, point.z);
    const y = screenY(p, point.x, point.z);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return (
    maxX > -margin && minX < frame.width + margin && maxY > -margin && minY < frame.height + margin
  );
}

function fillAreas(ctx: Ink, areas: readonly DrawnArea[], palette: MapPalette): void {
  for (const area of areas) {
    ctx.beginPath();
    trace(ctx, area.ring, true);
    ctx.fillStyle = palette.tokens.area[area.kind];
    ctx.fill();
  }
}

function paintDistricts(ctx: Ink, drawing: CityDrawing, palette: MapPalette, scale: number): void {
  const { tokens, light } = palette;
  for (const district of drawing.districts) {
    const accent = palette.lit(district.accent, 1);
    const open = district.state === 'open';
    const ground = mix(open ? tokens.area.plot : tokens.land, accent, open ? 0.2 : 0.46);
    ctx.beginPath();
    trace(ctx, district.ring, true);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = fade(mix(tokens.land, accent, 0.5), 0.4);
    ctx.stroke();
    ctx.fillStyle = ground;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6 / scale, 2);
    ctx.strokeStyle = fade(mix(ground, light.night > 0.5 ? '#ffffff' : accent, 0.5), 0.75);
    ctx.stroke();
  }
}

function paintWater(
  ctx: Ink,
  waters: readonly DrawnArea[],
  palette: MapPalette,
  scale: number,
): void {
  const { tokens } = palette;
  ctx.lineJoin = 'round';
  const each = (draw: (area: DrawnArea) => void): void => {
    waters.forEach(draw);
  };
  const shore = (width: number, colour: string): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    each((area) => {
      ctx.beginPath();
      trace(ctx, area.ring, true);
      ctx.stroke();
    });
  };
  shore(11, tokens.bank);
  shore(Math.max(5, 2.4 / scale), tokens.waterEdge);
  ctx.fillStyle = tokens.area.water;
  each((area) => {
    ctx.beginPath();
    trace(ctx, area.ring, true);
    ctx.fill();
  });
  ctx.beginPath();
  trace(ctx, RIVER_LINE, false);
  ctx.lineCap = 'round';
  ctx.strokeStyle = fade(tokens.waterDeep, 0.5);
  ctx.lineWidth = RIVER_WIDTH * 0.46;
  ctx.stroke();
}

/** Least width on screen, in pixels, so a road never thins to a hair. */
const LEAST_PX: Readonly<Record<RoadRank, number>> = {
  avenue: 3.4,
  main: 3.2,
  street: 2,
  lane: 1.1,
  path: 1,
};
/** Smaller roads are left out until they would be this wide, in pixels. */
const SHOWN_FROM_PX: Readonly<Record<RoadRank, number>> = {
  avenue: 0,
  main: 0,
  street: 0,
  lane: 1.3,
  path: 0.7,
};

function paintRoads(
  ctx: Ink,
  roads: readonly DrawnRoad[],
  palette: MapPalette,
  scale: number,
): void {
  const { tokens } = palette;
  const shown = roads.filter((road) => road.width * scale >= SHOWN_FROM_PX[road.rank]);
  const widthOf = (road: DrawnRoad): number => Math.max(road.width, LEAST_PX[road.rank] / scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const stroke = (road: DrawnRoad, width: number, colour: string): void => {
    ctx.beginPath();
    trace(ctx, road.points, false);
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  };
  for (const road of shown)
    if (road.rank !== 'path')
      stroke(road, widthOf(road) + Math.max(road.pavement * 2, 1.6 / scale), tokens.kerb);
  for (const road of shown) {
    const big = road.rank === 'avenue' || road.rank === 'main';
    const colour =
      road.rank === 'path'
        ? tokens.area.path
        : big
          ? tokens.roadMain
          : road.state === 'open'
            ? tokens.road
            : tokens.roadPlanned;
    stroke(road, widthOf(road), colour);
  }
  /* The painted middle, once a road is wide enough to have one. */
  for (const road of shown) {
    if (road.rank === 'path' || road.rank === 'lane' || road.width * scale < 11) continue;
    ctx.setLineDash([3.2, 3.4]);
    ctx.lineCap = 'butt';
    stroke(road, 0.32, tokens.paint);
    ctx.lineCap = 'round';
  }
  ctx.setLineDash([]);
}

function paintRails(ctx: Ink, drawing: CityDrawing, palette: MapPalette, scale: number): void {
  const width = Math.min(3, 1.5 + scale * 1.6) / scale;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const rail of drawing.rails) {
    ctx.beginPath();
    trace(ctx, rail.points, false);
    ctx.lineWidth = width * 2;
    ctx.strokeStyle = fade(palette.tokens.railCase, 0.86);
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = palette.light.night > 0.5 ? mix(rail.colour, '#ffffff', 0.28) : rail.colour;
    ctx.stroke();
  }
}

export function paintGround(
  ctx: Ink,
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): void {
  const { scale } = p.view;
  ctx.fillStyle = palette.tokens.land;
  ctx.fillRect(0, 0, frame.width, frame.height);
  const seen = drawing.areas.filter((area) => onScreen(p, frame, area.ring, 20));
  const roads = drawing.roads.filter((road) => onScreen(p, frame, road.points, 40));
  const pools = seen.filter((area) => area.kind === 'water' && area.id.includes('/'));
  const waters = seen.filter((area) => area.kind === 'water' && !area.id.includes('/'));
  const dry = seen.filter((area) => area.kind !== 'water');
  onGround(ctx, p, () => {
    fillAreas(
      ctx,
      dry.filter((area) => area.state === 'scenery'),
      palette,
    );
    paintDistricts(ctx, drawing, palette, scale);
    fillAreas(
      ctx,
      dry.filter((area) => area.state === 'planned' && area.kind !== 'wharf'),
      palette,
    );
    fillAreas(ctx, pools, palette);
    paintWater(ctx, waters, palette, scale);
    fillAreas(
      ctx,
      dry.filter((area) => area.state === 'open' || area.kind === 'wharf'),
      palette,
    );
    paintRoads(ctx, roads, palette, scale);
    paintRails(ctx, drawing, palette, scale);
  });
}
