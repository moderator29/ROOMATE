/**
 * The flat of the map: land, districts, water, roads and rail, in that order.
 *
 * Everything here is drawn in metres under one transform, so a road is as
 * wide as the road is, and leans with the view.
 */

import { fade, mix, type MapPalette } from './colours.ts';
import { ROOM_PX, landmarkAt, landmarkBox, landmarksShown } from './landmarks/anchors.ts';
import { RIVER_LINE } from '@roomate/content';
import type { MapFrame, MapView, Projector } from './projection.ts';
import { screenX, screenY, toScreen } from './projection.ts';
import { freeWidth, levelOf } from '../motion.ts';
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

/**
 * Where a district is lived in, the ground is trodden. It is a wide soft
 * stroke under the district's own streets, so its edge is the shape of its
 * streets and never a plate set down on a field.
 */
function paintTrodden(ctx: Ink, drawing: CityDrawing, palette: MapPalette): void {
  const { tokens } = palette;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const under = (width: number, share: number): void => {
    for (const district of drawing.districts) {
      const own = drawing.roads.filter(
        (road) => road.district === district.id && road.rank !== 'avenue',
      );
      ctx.beginPath();
      for (const road of own) trace(ctx, road.points, false);
      ctx.lineWidth = width;
      ctx.strokeStyle = mix(tokens.land, palette.lit(district.accent), share);
      ctx.stroke();
    }
  };
  under(62, palette.snowy ? 0.05 : 0.14);
  under(44, palette.snowy ? 0.13 : 0.3);
}

/** Floes held against the banks: where each lies, how far out, how big. */
function paintIce(ctx: Ink, palette: MapPalette): void {
  ctx.fillStyle = palette.tokens.ice;
  ctx.beginPath();
  RIVER_LINE.forEach((point, k) => {
    const next = RIVER_LINE[k + 1];
    if (next === undefined) return;
    const run = Math.hypot(next.x - point.x, next.z - point.z);
    const nx = -(next.z - point.z) / run;
    const nz = (next.x - point.x) / run;
    for (const side of [-1, 1] as const) {
      const wander = Math.sin(k * 2.7 + side) * 0.5 + 0.5;
      const reach = 3 + wander * 6;
      const from = (point.width / 2 + 1) * side;
      const to = (point.width / 2 - reach) * side;
      ctx.moveTo(point.x + nx * from, point.z + nz * from);
      ctx.lineTo(next.x + nx * from, next.z + nz * from);
      ctx.lineTo(next.x + nx * (to + side * 2), next.z + nz * (to + side * 2));
      ctx.lineTo((point.x + next.x) / 2 + nx * to, (point.z + next.z) / 2 + nz * to);
      ctx.lineTo(point.x + nx * (to + side * 2.6), point.z + nz * (to + side * 2.6));
      ctx.closePath();
      if (k % 3 !== 0) continue;
      const out = to - side * (4 + wander * 6);
      const x = point.x + nx * out;
      const z = point.z + nz * out;
      ctx.moveTo(x + 4.6, z);
      ctx.lineTo(x + 1.2, z + 2.6);
      ctx.lineTo(x - 3.6, z + 1.6);
      ctx.lineTo(x - 2.8, z - 2.2);
      ctx.closePath();
    }
  });
  ctx.fill();
}

function paintWater(
  ctx: Ink,
  waters: readonly DrawnArea[],
  palette: MapPalette,
  scale: number,
): void {
  const { tokens } = palette;
  ctx.lineJoin = 'round';
  const shore = (width: number, colour: string): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    for (const area of waters) {
      ctx.beginPath();
      trace(ctx, area.ring, true);
      ctx.stroke();
    }
  };
  shore(12, tokens.bank);
  shore(Math.max(4, 2 / scale), tokens.waterEdge);
  ctx.fillStyle = tokens.area.water;
  for (const area of waters) {
    ctx.beginPath();
    trace(ctx, area.ring, true);
    ctx.fill();
  }
  /* Deeper down the middle: each length as wide as the river is there. */
  ctx.lineCap = 'round';
  ctx.strokeStyle = tokens.waterDeep;
  for (let k = 0; k + 1 < RIVER_LINE.length; k += 1) {
    const a = RIVER_LINE[k];
    const b = RIVER_LINE[k + 1];
    if (a === undefined || b === undefined) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.z);
    ctx.lineTo(b.x, b.z);
    ctx.lineWidth = a.width * 0.46;
    ctx.stroke();
  }
  if (palette.snowy) paintIce(ctx, palette);
}

const LAMP = '#ffb765';

/** Least width on screen, in pixels, so a road never thins to a hair. */
const LEAST_PX: Readonly<Record<RoadRank, number>> = {
  avenue: 4.5,
  main: 4.2,
  street: 2.6,
  lane: 1.25,
  path: 1,
};
/** Smaller roads are left out until they would be this wide, in pixels. */
const SHOWN_FROM_PX: Readonly<Record<RoadRank, number>> = {
  avenue: 0,
  main: 0,
  street: 0,
  lane: 1,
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
      stroke(road, widthOf(road) + Math.max(road.pavement * 2, 1.5 / scale), tokens.kerb);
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

/** Metres between two lamps on one side of a road. */
const LAMP_EVERY = 27;

/**
 * Street lamps after dark, on every road that is used: the avenues, the
 * suburbs' own streets, and the streets of a district that is open. One that
 * is not built has nobody to light it for, and stays dark.
 */
function paintLamps(
  ctx: Ink,
  roads: readonly DrawnRoad[],
  palette: MapPalette,
  scale: number,
): void {
  const { night } = palette.light;
  if (night < 0.15) return;
  const lit = roads.filter(
    (road) => road.rank !== 'path' && (road.rank === 'avenue' || road.state !== 'planned'),
  );
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [wide, alpha] of [
    [2.6, 0.13],
    [1.3, 0.2],
  ] as const) {
    for (const road of lit) {
      ctx.beginPath();
      trace(ctx, road.points, false);
      ctx.lineWidth = Math.max(road.width, LEAST_PX[road.rank] / scale) * wide;
      ctx.strokeStyle = fade(LAMP, alpha * night);
      ctx.stroke();
    }
  }
  ctx.fillStyle = fade('#ffe2ad', night);
  ctx.beginPath();
  for (const road of lit) {
    const size = (road.rank === 'lane' ? 0.6 : 0.95) / scale;
    const every = road.rank === 'lane' ? LAMP_EVERY * 1.3 : LAMP_EVERY;
    let left = every / 2;
    let side = 1;
    for (let k = 0; k + 1 < road.points.length; k += 1) {
      const a = road.points[k];
      const b = road.points[k + 1];
      if (a === undefined || b === undefined) continue;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length === 0) continue;
      const dx = (b.x - a.x) / length;
      const dz = (b.z - a.z) / length;
      const off = road.width / 2 + 1;
      for (; left < length; left += every) {
        side = -side;
        const x = a.x + dx * left - dz * off * side;
        const z = a.z + dz * left + dx * off * side;
        ctx.moveTo(x + size, z);
        ctx.arc(x, z, size, 0, Math.PI * 2);
      }
      left -= length;
    }
  }
  ctx.fill();
}

/** A line in its own colour with a pale edge, thicker than any street it crosses. */
function paintRails(ctx: Ink, drawing: CityDrawing, palette: MapPalette, scale: number): void {
  const width = Math.min(4.6, 3 + scale * 1.4) / scale;
  const { night } = palette.light;
  const colourOf = (colour: string): string => mix(colour, '#ffffff', night > 0.5 ? 0.22 : 0);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const pass = (each: number, colour: (own: string) => string): void => {
    for (const rail of drawing.rails) {
      ctx.beginPath();
      trace(ctx, rail.points, false);
      ctx.lineWidth = each;
      ctx.strokeStyle = colour(rail.colour);
      ctx.stroke();
    }
  };
  pass(width + 3 / scale, () => palette.tokens.railCase);
  pass(width, colourOf);
}

/** The stops, over the buildings: a white dot ringed in its line, in ink where lines meet. */
function paintDots(ctx: Ink, drawing: CityDrawing, palette: MapPalette, scale: number): void {
  const { night } = palette.light;
  for (const station of drawing.stations) {
    const line = drawing.rails.find((rail) => rail.id === station.lines[0]);
    const r = (station.lines.length > 1 ? 5 : 4) / scale;
    ctx.beginPath();
    ctx.arc(station.at.x, station.at.z, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2.2 / scale;
    ctx.strokeStyle =
      station.lines.length > 1
        ? '#0d1730'
        : mix(line?.colour ?? '#0d1730', '#ffffff', night > 0.5 ? 0.22 : 0);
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
    paintTrodden(ctx, drawing, palette);
    fillAreas(
      ctx,
      dry.filter((area) => area.state === 'planned' && area.kind !== 'wharf'),
      palette,
    );
    ctx.fillStyle = palette.snowy ? palette.tokens.ice : palette.tokens.area.water;
    for (const pool of pools) {
      ctx.beginPath();
      trace(ctx, pool.ring, true);
      ctx.fill();
    }
    paintWater(ctx, waters, palette, scale);
    fillAreas(
      ctx,
      dry.filter((area) => area.state === 'open' || area.kind === 'wharf'),
      palette,
    );
    paintRoads(ctx, roads, palette, scale);
    paintLamps(ctx, roads, palette, scale);
    paintRails(ctx, drawing, palette, scale);
  });
}

/** The stations that say their name: none while the districts are saying theirs. */
export const namedStations = (
  drawing: CityDrawing,
  view: MapView,
  frame: MapFrame,
): CityDrawing['stations'] =>
  freeWidth(frame) < ROOM_PX || levelOf(view, frame) === 'city' ? [] : drawing.stations;

/** A street this wide on the screen, in pixels, has room for its name. */
const STREET_NAME_FROM_PX = 17;
/** The same name again no sooner than this many pixels on. */
const STREET_NAME_EVERY_PX = 300;

/** Street names, written along the roads from the level where a road is wide enough. */
export function paintStreetNames(
  ctx: Ink,
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): void {
  if (freeWidth(frame) < ROOM_PX) return;
  const { scale } = p.view;
  const pale = palette.snowy || palette.light.night > 0.5;
  ctx.save();
  ctx.font = "600 14px 'Mona Sans', system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.fillStyle = pale ? 'rgba(240, 245, 255, 0.92)' : 'rgba(38, 50, 78, 0.86)';
  const written = new Map<string, { readonly x: number; readonly y: number }[]>();
  for (const road of drawing.roads) {
    const { name } = road;
    if (name === null || road.width * scale < STREET_NAME_FROM_PX) continue;
    const wide = ctx.measureText(name).width;
    ctx.strokeStyle = road.rank === 'main' ? palette.tokens.roadMain : palette.tokens.road;
    road.points.slice(1).forEach((point, k) => {
      const before = road.points[k];
      if (before === undefined) return;
      const [a, b] = [toScreen(p, before), toScreen(p, point)];
      if (Math.hypot(b.x - a.x, b.y - a.y) < wide + 24) return;
      const at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (at.x < 0 || at.x > frame.width || at.y < 0 || at.y > frame.height) return;
      const same = written.get(name) ?? [];
      if (same.some((q) => Math.hypot(q.x - at.x, q.y - at.y) < STREET_NAME_EVERY_PX)) return;
      written.set(name, [...same, at]);
      const [left, right] = a.x < b.x ? [a, b] : [b, a];
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate(Math.atan2(right.y - left.y, right.x - left.x));
      /* Laid in the road's own colour first: the white line stops for a name. */
      ctx.strokeText(name, 0, 0.5);
      ctx.fillText(name, 0, 0.5);
      ctx.restore();
    });
  }
  ctx.restore();
}

export function paintStationNames(
  ctx: Ink,
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): void {
  const night = palette.light.night > 0.5;
  ctx.font = "600 14px 'Mona Sans', system-ui, sans-serif";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  const stands = landmarksShown(drawing.districts, p.view.scale, frame).map((district) =>
    landmarkBox(toScreen(p, landmarkAt(district)), p.view.scale, district.id),
  );
  for (const station of namedStations(drawing, p.view, frame)) {
    const at = toScreen(p, station.at);
    /* Never across a landmark: that one needs no name. */
    const end = at.x + 14 + station.name.length * 8;
    if (stands.some((b) => at.x < b.x1 && end > b.x0 && at.y + 9 > b.y0 && at.y - 9 < b.y1))
      continue;
    ctx.strokeStyle = night ? '#0d1730' : '#ffffff';
    ctx.strokeText(station.name, at.x + 12, at.y);
    ctx.fillStyle = night ? '#ffffff' : '#0d1730';
    ctx.fillText(station.name, at.x + 12, at.y);
  }
}

export function paintStops(
  ctx: Ink,
  p: Projector,
  drawing: CityDrawing,
  palette: MapPalette,
): void {
  onGround(ctx, p, () => {
    paintDots(ctx, drawing, palette, p.view.scale);
  });
}
