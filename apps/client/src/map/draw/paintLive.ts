/**
 * What moves on the map, painted over the still picture every frame: trains
 * and trams where the timetable has them, the way to a place, light on the
 * river, and the day's own sky.
 */

import { paintVeil } from './veil.ts';
import { paintWinterLife } from './paintWinterLife.ts';
import type { CityDrawing, DrawnDistrict } from './types.ts';
import type { CityPoint } from '@roomate/sim';
import { fade, mix, type MapPalette } from './colours.ts';
import { halo, shining } from './glow.ts';
import { RIVER_LINE } from '@roomate/content';
import { onGround, trace } from './paintGround.ts';
import { screenHeading, screenX, screenY, type MapFrame, type Projector } from './projection.ts';

type Ink = CanvasRenderingContext2D;

export interface LiveVehicle {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly colour: string;
  readonly cars: number;
}

export interface LiveOptions {
  readonly p: Projector;
  readonly frame: MapFrame;
  readonly palette: MapPalette;
  /** Real seconds the map has been open: what drifts and glints reads this. */
  readonly seconds: number;
  readonly vehicles: readonly LiveVehicle[];
  readonly route: readonly CityPoint[] | null;
  readonly drawing: CityDrawing;
  /** Districts whose mist is parting, and how far it has gone, 0 to 1. */
  readonly parting?: { readonly districts: readonly DrawnDistrict[]; readonly gone: number };
}

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

function paintGlints(ctx: Ink, { p, frame, palette, seconds }: LiveOptions): void {
  ctx.strokeStyle = palette.tokens.glint;
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.4;
  RIVER_LINE.forEach((point, k) => {
    const shine = Math.sin(seconds * 0.9 + k * 1.7);
    if (shine < 0.1) return;
    const side = Math.sin(k * 12.9) * 13;
    const x = screenX(p, point.x + seconds * 0.6, point.z + side);
    const y = screenY(p, point.x + seconds * 0.6, point.z + side);
    if (x < 0 || x > frame.width || y < 0 || y > frame.height) return;
    const half = Math.min(9, 3 + p.view.scale * 4) * shine;
    ctx.globalAlpha = shine * 0.75;
    ctx.beginPath();
    ctx.moveTo(x - half, y);
    ctx.lineTo(x + half, y);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

function paintRoute(ctx: Ink, { p, palette, seconds, route }: LiveOptions): void {
  if (route === null || route.length < 2) return;
  const px = 1 / p.view.scale;
  onGround(ctx, p, () => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    trace(ctx, route, false);
    ctx.lineWidth = 9.5 * px;
    ctx.strokeStyle = palette.tokens.routeCase;
    ctx.stroke();
    ctx.lineWidth = 6 * px;
    ctx.strokeStyle = palette.tokens.route;
    ctx.stroke();
    /* Light running along it, the way you are going. */
    ctx.setLineDash([2 * px, 16 * px]);
    ctx.lineDashOffset = -((seconds * 22) % 18) * px;
    ctx.lineWidth = 2.6 * px;
    ctx.strokeStyle = fade(palette.light.night > 0.5 ? '#0d1730' : '#ffffff', 0.9);
    ctx.stroke();
    ctx.setLineDash([]);
  });
}

function paintVehicles(ctx: Ink, { p, palette, vehicles }: LiveOptions): void {
  ctx.lineCap = 'round';
  for (const vehicle of vehicles) {
    const turn = screenHeading(p, vehicle.heading);
    const x = screenX(p, vehicle.x, vehicle.z);
    const y = screenY(p, vehicle.x, vehicle.z);
    const half = 2.6 + vehicle.cars * 1.9;
    const dx = Math.sin(turn) * half;
    const dy = -Math.cos(turn) * half;
    const line = (width: number, colour: string, drop = 0): void => {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.moveTo(x - dx, y - dy + drop);
      ctx.lineTo(x + dx, y + dy + drop);
      ctx.stroke();
    };
    const { dark } = palette.light;
    if (dark > 0.3) {
      /* After dark it is a thread of light, drawn out behind it. */
      const long = 20 + vehicle.cars * 9;
      const [ux, uy] = [dx / half, dy / half];
      const tail = { x: x - ux * long, y: y - uy * long };
      const thread = ctx.createLinearGradient(x, y, tail.x, tail.y);
      const glow = mix(vehicle.colour, '#ffdf9c', 0.62);
      thread.addColorStop(0, fade(glow, 0.95 * dark));
      thread.addColorStop(1, fade(glow, 0));
      shining(ctx, () => {
        ctx.strokeStyle = thread;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tail.x, tail.y);
        ctx.stroke();
        halo(ctx, { x, y }, 20, glow, 0.6 * dark);
      });
    }
    line(8, palette.tokens.shadow, 3);
    line(8, '#ffffff');
    line(5, vehicle.colour);
    /* The driver's window, so you can see which way it is going. */
    ctx.fillStyle = palette.light.night > 0.4 ? '#ffe3a0' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Clouds over the city: where each one starts, how big, how high up the screen. */
const CLOUDS = [
  { at: 0.12, up: 0.1, size: 1, speed: 1 },
  { at: 0.72, up: 0.02, size: 1.25, speed: 0.8 },
  { at: 0.27, up: 0.9, size: 1, speed: 0.9 },
  { at: 0.95, up: 0.62, size: 0.8, speed: 1.15 },
  { at: 0.2, up: 0.66, size: 0.9, speed: 1.05 },
  { at: 0.6, up: 0.34, size: 1.1, speed: 0.95 },
] as const;
/** The first few are out on a clear day; the rest come with the cloud. */
const CLEAR_DAY_CLOUDS = 3;
const EARED = 2;
/** The first cloud has ears. It is only a cloud. */
const EARS = [
  [-19, -21, -0.5],
  [27, -27, 0.5],
] as const;
const PUFFS = [
  [-34, 4, 17],
  [-14, -7, 23],
  [12, -10, 26],
  [35, 0, 19],
  [2, 7, 24],
] as const;

function paintClouds(ctx: Ink, { p, frame, palette, seconds }: LiveOptions): void {
  /* They belong to the far view: come down under them and they are gone. */
  const alpha = farShare(p.view.scale);
  if (alpha === 0) return;
  const { light } = palette;
  const out = Math.round(
    CLEAR_DAY_CLOUDS + (CLOUDS.length - CLEAR_DAY_CLOUDS) * clamp01(light.cloud * 2),
  );
  const wide = frame.width + 260;
  const draw = (x: number, y: number, size: number, ears: boolean): void => {
    ctx.beginPath();
    for (const [dx, dy, turn] of ears ? EARS : []) {
      ctx.moveTo(x + dx * size, y + dy * size);
      ctx.ellipse(x + dx * size, y + dy * size, 8 * size, 12.5 * size, turn, 0, Math.PI * 2);
    }
    for (const [dx, dy, r] of PUFFS) {
      ctx.moveTo(x + (dx + r) * size, y + dy * size);
      ctx.ellipse(x + dx * size, y + dy * size, r * size, r * size * 0.66, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  };
  CLOUDS.slice(0, out).forEach((cloud, k) => {
    const x = ((cloud.at * wide + seconds * 3.2 * cloud.speed) % wide) - 130;
    const y = frame.top + cloud.up * (frame.height - frame.top - frame.bottom);
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = palette.tokens.shadow;
    draw(x + 16, y + 46, cloud.size * 0.94, k === EARED);
    /* A shaded belly under a lit top, so a white cloud still shows over white ground. */
    ctx.globalAlpha = alpha * (light.night > 0.5 ? 0.34 : 0.9);
    ctx.fillStyle = palette.lit('#b9c8dd', light.glow > 0 ? 0.95 : 1);
    draw(x + 2, y + 5, cloud.size, k === EARED);
    ctx.fillStyle = palette.lit(
      light.cloud > 0.5 ? '#dfe4ea' : '#ffffff',
      light.glow > 0 ? 0.95 : 1,
    );
    draw(x, y, cloud.size, k === EARED);
  });
  ctx.globalAlpha = 1;
}

/** How much of the far view's own dressing shows at a scale: all over the city, none in a street. */
export const farShare = (scale: number): number => clamp01((0.62 - scale) / 0.22);

/**
 * The far view is lit on the city and falls away to deep woodland at the
 * edges. Painted once into a small canvas of its own: it only changes with the
 * hour and the free screen, never with the view.
 */
export function paintEdges(ctx: Ink, frame: MapFrame, palette: MapPalette): void {
  const x = frame.left + (frame.width - frame.left - frame.right) / 2;
  const y = frame.top + (frame.height - frame.top - frame.bottom) / 2;
  const reach = Math.hypot(frame.width - frame.left, frame.height - frame.bottom) / 2;
  const light = ctx.createRadialGradient(x, y, reach * 0.5, x, y, reach * 1.12);
  const far = palette.snowy ? '#5f7fb0' : '#1f5a45';
  const deep = palette.light.night > 0.5 ? '#050a17' : far;
  light.addColorStop(0, fade(deep, 0));
  light.addColorStop(1, fade(deep, 0.5));
  ctx.clearRect(0, 0, frame.width, frame.height);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, frame.width, frame.height);
  const { dark } = palette.light;
  if (dark < 0.1) return;
  /* By night the far edge lies in haze, so what is near stands in front of it. */
  const haze = ctx.createLinearGradient(0, 0, 0, frame.height * 0.42);
  haze.addColorStop(0, fade('#8fa2e2', 0.36 * dark));
  haze.addColorStop(0.5, fade('#7f93d6', 0.14 * dark));
  haze.addColorStop(1, fade('#7f93d6', 0));
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, frame.width, frame.height);
}

const DROPS = 110;

/** Rain leans with the wind; sleet falls slower and lands white. */
function paintRain(ctx: Ink, { frame, palette, seconds }: LiveOptions): void {
  const { light } = palette;
  if (!light.wet) return;
  ctx.strokeStyle = fade(light.night > 0.5 ? '#a9c4f0' : '#ffffff', 0.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.1;
  const speed = light.sleet ? 190 : 520;
  ctx.beginPath();
  for (let k = 0; k < DROPS; k += 1) {
    const seat = (k * 0.6180339) % 1;
    const y = ((k * 73.7 + seconds * speed * (0.8 + seat * 0.4)) % (frame.height + 40)) - 20;
    const x = ((seat * frame.width * 1.3 - y * 0.16) % (frame.width + 30)) + 10;
    if (light.sleet && k % 2 === 0) {
      ctx.fillRect(x, y, 2, 2);
      continue;
    }
    ctx.moveTo(x, y);
    ctx.lineTo(x - 2.4, y + 13);
  }
  ctx.stroke();
}

const FLAKES = 70;

/** Snow falls on a winter city all day: a few soft flakes, slow and swaying. */
function paintSnowfall(ctx: Ink, { frame, palette, seconds }: LiveOptions): void {
  if (!palette.snowy || palette.light.wet) return;
  ctx.fillStyle = palette.light.night > 0.5 ? 'rgba(214, 226, 255, 0.8)' : '#ffffff';
  ctx.beginPath();
  for (let k = 0; k < FLAKES; k += 1) {
    const seat = (k * 0.6180339) % 1;
    const y = ((k * 61.3 + seconds * (17 + seat * 20)) % (frame.height + 20)) - 10;
    const x = seat * frame.width + Math.sin(seconds * 0.7 + k) * 12;
    const r = 0.9 + ((k * 7) % 10) * 0.12;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

export function paintLive(ctx: Ink, options: LiveOptions): void {
  paintGlints(ctx, options);
  paintWinterLife(ctx, options, options.drawing);
  paintRoute(ctx, options);
  paintVehicles(ctx, options);
  for (const district of options.parting?.districts ?? [])
    paintVeil(ctx, options.p, district, options.palette, options.parting?.gone ?? 1);
  paintClouds(ctx, options);
  paintSnowfall(ctx, options);
  paintRain(ctx, options);
}
