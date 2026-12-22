/**
 * One frame of the mini map: the painted ground, the way still to go, the
 * marks, and the player. Plain arithmetic on a canvas, no React.
 */

import type { GuidePoint } from '@roomate/sim';
import { MINI_MAP } from '@roomate/content';
import type { MapTokens } from '../map/draw/colours.ts';
import { drawCar, drawPin, drawPointer, drawTick, drawYou } from './marks.ts';
import type { GroundSheet } from './sheet.ts';

export interface MiniFrame {
  /** CSS pixels, and the screen's own pixels in one of them. */
  readonly size: number;
  readonly ratio: number;
  readonly at: GuidePoint;
  /** Radians, 0 is +z, as the sim has it. */
  readonly facing: number;
  /** How far the map is turned: 0 is north up. */
  readonly bearing: number;
  readonly pxPerM: number;
  /** Pixels the player sits below the middle; less than nothing is above it. */
  readonly drop: number;
  /** Pixels at the foot of the map that the next turn is written over. */
  readonly foot: number;
  readonly sheet: GroundSheet | null;
  readonly tokens: MapTokens;
  /** From the player himself, whether or not he is on it. */
  readonly way: readonly GuidePoint[];
  /** The walk from the bay to the door, dotted. */
  readonly onward: readonly GuidePoint[];
  readonly end: GuidePoint | null;
  readonly cars: readonly (GuidePoint & { readonly heading: number })[];
  readonly driving: boolean;
}

export interface Placed {
  readonly x: number;
  readonly y: number;
  /** False when the point was off the map and is held at its edge. */
  readonly on: boolean;
  /** From the player to it, radians clockwise from up. */
  readonly towards: number;
}

/** A point of the ground on the map's face. Pure, so it is tested. */
export function placeOn(
  frame: Pick<MiniFrame, 'size' | 'at' | 'bearing' | 'pxPerM' | 'drop' | 'foot'>,
  point: GuidePoint,
  inset: number,
): Placed {
  const dx = (point.x - frame.at.x) * frame.pxPerM;
  const dz = (point.z - frame.at.z) * frame.pxPerM;
  const sin = Math.sin(frame.bearing);
  const cos = Math.cos(frame.bearing);
  const half = frame.size / 2;
  const x = dx * cos - dz * sin;
  const y = dx * sin + dz * cos;
  /* Held at the edge along the line from the player, so an edge pin still points the way. */
  const room = (away: number, low: number, high: number): number =>
    away > 0 ? high / away : away < 0 ? low / away : Number.POSITIVE_INFINITY;
  const share = Math.min(
    1,
    room(x, -half + inset, half - inset),
    room(y, -half + inset - frame.drop, half - inset - frame.drop - frame.foot),
  );
  return {
    x: half + x * share,
    y: half + frame.drop + y * share,
    on: share === 1,
    towards: Math.atan2(x, -y),
  };
}

/** What is left of a way from a distance along it. */
export function wayLeft(points: readonly GuidePoint[], along: number): readonly GuidePoint[] {
  let walked = 0;
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    if (a === undefined || b === undefined) continue;
    const span = Math.hypot(b.x - a.x, b.z - a.z);
    if (walked + span > along) {
      const t = span === 0 ? 0 : (along - walked) / span;
      return [{ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, ...points.slice(k)];
    }
    walked += span;
  }
  return points.slice(-1);
}

/** What is left of a way, drawn from where he really is: there is always a line back to it. */
export function wayFrom(
  at: GuidePoint,
  points: readonly GuidePoint[],
  along: number,
): readonly GuidePoint[] {
  return points.length === 0 ? [] : [{ x: at.x, z: at.z }, ...wayLeft(points, along)];
}

function trace(ctx: CanvasRenderingContext2D, line: readonly GuidePoint[]): void {
  ctx.beginPath();
  line.forEach((point, k) => {
    if (k === 0) ctx.moveTo(point.x, point.z);
    else ctx.lineTo(point.x, point.z);
  });
}

export function paintMini(ctx: CanvasRenderingContext2D, frame: MiniFrame): void {
  const { size, ratio, at, bearing, pxPerM, drop, sheet } = frame;
  const half = size / 2;
  const { tokens } = frame;
  const inset = MINI_MAP.insetPx;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = tokens.land;
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(half, half + drop);
  ctx.rotate(bearing);
  ctx.scale(pxPerM, pxPerM);
  ctx.translate(-at.x, -at.z);
  if (sheet !== null)
    ctx.drawImage(sheet.picture, sheet.minX, sheet.minZ, sheet.width, sheet.depth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (frame.onward.length > 1) {
    trace(ctx, frame.onward);
    ctx.setLineDash([0, 6 / pxPerM]);
    ctx.strokeStyle = tokens.routeCase;
    ctx.lineWidth = 6.5 / pxPerM;
    ctx.stroke();
    ctx.strokeStyle = tokens.route;
    ctx.lineWidth = 4 / pxPerM;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (frame.way.length > 1) {
    trace(ctx, frame.way);
    const width = frame.driving ? 6 : 4.5;
    ctx.strokeStyle = tokens.routeCase;
    ctx.lineWidth = (width + 4) / pxPerM;
    ctx.stroke();
    ctx.strokeStyle = tokens.route;
    ctx.lineWidth = width / pxPerM;
    ctx.stroke();
  }
  ctx.restore();

  for (const car of frame.cars) {
    const spot = placeOn(frame, car, inset);
    drawCar(
      ctx,
      spot.x,
      spot.y,
      spot.on ? 20 : 16,
      Math.PI - car.heading + bearing,
      tokens.car,
      tokens.labelHalo,
    );
  }
  if (frame.end !== null) {
    const spot = placeOn(frame, frame.end, inset);
    if (spot.on) drawPin(ctx, spot.x, spot.y, 26, tokens.pin);
    else drawPointer(ctx, spot.x, spot.y, 18, spot.towards, tokens.pin);
  }
  if (bearing !== 0) {
    /* Which way north has gone, as a tick on the rim. */
    const north = placeOn(frame, { x: at.x, z: at.z - size / pxPerM }, 8);
    drawTick(ctx, north.x, north.y, 9, north.towards, tokens.label, tokens.labelHalo);
  }
  const heading = Math.PI - frame.facing + bearing;
  /* The map's own car colour, not his: the way under it is blue, and a blue car was lost on it. */
  if (frame.driving) drawCar(ctx, half, half + drop, 28, heading, tokens.car, tokens.labelHalo);
  else drawYou(ctx, half, half + drop, 20, heading, tokens.you);
}
