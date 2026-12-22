/**
 * Light after dark: what falls out of a window onto the snow, and the pool
 * under a street lamp.
 *
 * It is one soft spot, painted once for each colour and laid down many times,
 * added to what is under it as light is. Flat on the ground it leans with the
 * map; on a wall or round a lamp it faces the viewer.
 */

import { fade, type MapPalette } from './colours.ts';
import { onGround } from './paintGround.ts';
import { screenX, screenY, toScreen, type Projector } from './projection.ts';
import type { CityPoint, DrawnDistrict, DrawnRoad } from './types.ts';

type Ink = CanvasRenderingContext2D;

const SPOT_PX = 64;
const spots = new Map<string, HTMLCanvasElement | null>();

/** A round of light, bright in the middle and gone at the edge with no line to see. */
function spotOf(colour: string): HTMLCanvasElement | null {
  const held = spots.get(colour);
  if (held !== undefined) return held;
  const canvas = document.createElement('canvas');
  canvas.width = SPOT_PX;
  canvas.height = SPOT_PX;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    const half = SPOT_PX / 2;
    const light = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (const [at, alpha] of [
      [0, 1],
      [0.18, 0.78],
      [0.42, 0.36],
      [0.7, 0.1],
      [1, 0],
    ] as const)
      light.addColorStop(at, fade(colour, alpha));
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, SPOT_PX, SPOT_PX);
  }
  const made = ctx === null ? null : canvas;
  spots.set(colour, made);
  return made;
}

/** Adds light, and leaves the canvas as it was. */
export function shining(ctx: Ink, draw: () => void): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  draw();
  ctx.restore();
}

/** Round a lamp, facing the viewer, in pixels. */
export function halo(
  ctx: Ink,
  at: { readonly x: number; readonly y: number },
  r: number,
  colour: string,
  alpha: number,
): void {
  const spot = spotOf(colour);
  if (spot === null) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(spot, at.x - r, at.y - r, r * 2, r * 2);
}

export interface Spill {
  readonly at: CityPoint;
  /** The way the wall it comes from looks, a step on the ground. */
  readonly nx: number;
  readonly nz: number;
  /** Along the wall, and out from it, metres. */
  readonly wide: number;
  readonly reach: number;
  readonly alpha: number;
}

/** Light on the ground in front of lit walls. */
export function paintSpills(
  ctx: Ink,
  p: Projector,
  spills: readonly Spill[],
  colour: string,
): void {
  const spot = spotOf(colour);
  if (spot === null || spills.length === 0) return;
  onGround(ctx, p, () => {
    shining(ctx, () => {
      for (const { at, nx, nz, wide, reach, alpha } of spills) {
        ctx.save();
        ctx.globalAlpha = alpha;
        /* Laid along the wall: x runs with it, y runs out from it. */
        ctx.transform(nz, -nx, nx, nz, at.x, at.z);
        ctx.drawImage(spot, -wide / 2, -reach * 0.62, wide, reach * 1.62);
        ctx.restore();
      }
    });
  });
}

/**
 * The haze over a town that is up, seen from outside it: over the districts
 * that are open and the suburbs' streets, and never over one under its mist.
 * It thins as the map comes down into the streets, and as the city goes to bed.
 */
export function paintTownGlow(
  ctx: Ink,
  p: Projector,
  districts: readonly DrawnDistrict[],
  palette: MapPalette,
): void {
  const { dark, awake } = palette.light;
  const far = Math.max(0, Math.min(1, (0.9 - p.view.scale) / 0.45));
  const alpha = dark * far * (0.1 + awake * 0.17);
  if (alpha < 0.02) return;
  shining(ctx, () => {
    for (const { state, centre, size } of districts) {
      if (state !== 'open') continue;
      const r = (Math.max(size.width, size.depth) * 0.72 + 70) * p.view.scale;
      halo(ctx, toScreen(p, centre), r, '#ff9d4d', alpha);
    }
  });
}

/* ---------- Street lamps ---------- */

/** Metres between two lamps on one side of a road. */
const LAMP_EVERY = 27;
/** Up close a lamp is a lamp: a post, a head and its own pool. Further out a road is a warm line. */
export const LAMPS_FROM = 0.5;

const LAMP = { light: '#ffb765', head: '#fff0cf', tall: 5.2, pool: 17 } as const;

export interface StreetLamp extends CityPoint {
  /** Where its light falls: over the road, not over the wall behind it. */
  readonly pool: CityPoint;
}

/** Whether a road has anybody to light it for. */
export const isLit = (road: DrawnRoad): boolean =>
  road.rank !== 'path' && (road.rank === 'avenue' || road.state !== 'planned');

const lampsOf = new WeakMap<DrawnRoad, readonly StreetLamp[]>();

/** The lamps along a road, one side and then the other. */
export function lampsAlong(road: DrawnRoad): readonly StreetLamp[] {
  const held = lampsOf.get(road);
  if (held !== undefined) return held;
  const lamps: StreetLamp[] = [];
  const every = road.rank === 'lane' ? LAMP_EVERY * 1.3 : LAMP_EVERY;
  const off = road.width / 2 + 1;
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
    for (; left < length; left += every) {
      side = -side;
      const at = (out: number): CityPoint => ({
        x: a.x + dx * left - dz * out * side,
        z: a.z + dz * left + dx * out * side,
      });
      lamps.push({ ...at(off), pool: at(off - Math.min(4, road.width * 0.36)) });
    }
    left -= length;
  }
  lampsOf.set(road, lamps);
  return lamps;
}

/** The pools they stand in: soft at the edge, and flat on the ground. */
export function paintPools(
  ctx: Ink,
  p: Projector,
  lamps: readonly StreetLamp[],
  palette: MapPalette,
): void {
  const spot = spotOf(LAMP.light);
  if (spot === null) return;
  const r = LAMP.pool;
  onGround(ctx, p, () => {
    shining(ctx, () => {
      ctx.globalAlpha = 0.62 * palette.light.dark;
      for (const { pool } of lamps) ctx.drawImage(spot, pool.x - r, pool.z - r, r * 2, r * 2);
    });
  });
}

/** One lamp standing in its place among the houses. */
export function paintLampPost(ctx: Ink, p: Projector, lamp: StreetLamp, palette: MapPalette): void {
  const { dark } = palette.light;
  const x = screenX(p, lamp.x, lamp.z);
  const foot = screenY(p, lamp.x, lamp.z);
  const top = screenY(p, lamp.x, lamp.z, LAMP.tall);
  ctx.strokeStyle = palette.lit('#3d4660');
  ctx.lineWidth = Math.max(1, 0.32 * p.view.scale);
  ctx.beginPath();
  ctx.moveTo(x, foot);
  ctx.lineTo(x, top);
  ctx.stroke();
  const r = Math.max(1.3, 0.62 * p.view.scale);
  shining(ctx, () => {
    halo(ctx, { x, y: top }, r * 6, LAMP.light, dark * 0.7);
  });
  ctx.fillStyle = fade(LAMP.head, 0.35 + dark * 0.65);
  ctx.beginPath();
  ctx.arc(x, top, r, 0, Math.PI * 2);
  ctx.fill();
}
