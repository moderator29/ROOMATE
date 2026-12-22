/**
 * The small things on open ground (`smalls.ts`), drawn nearly twice as
 * big as they are: at a street's scale a true bin is three pixels.
 */

import { fade, type MapPalette } from './colours.ts';
import { screenX, screenY, type Projector } from './projection.ts';
import type { DrawnSmall } from './types.ts';

type Ink = CanvasRenderingContext2D;

const BIG = 1.8;
const STEP_M = 2.5;
const BINS = ['#3f7d5c', '#3a6ea5', '#b8792f'] as const;

/** A point of the thing itself: `along` it, `across` it, and off the ground. */
const spot =
  (p: Projector, small: DrawnSmall) =>
  (along: number, across: number, up = 0): { x: number; y: number } => {
    const x = small.x + Math.cos(small.turn) * along - Math.sin(small.turn) * across;
    const z = small.z + Math.sin(small.turn) * along + Math.cos(small.turn) * across;
    return { x: screenX(p, x, z), y: screenY(p, x, z, up) };
  };

function dot(ctx: Ink, x: number, y: number, rx: number, ry = rx): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Left, right, left: a pad and its toes, wandering a little, as somebody with nowhere to be. */
export function paintPrints(ctx: Ink, p: Projector, small: DrawnSmall, palette: MapPalette): void {
  if (!palette.snowy) return;
  const at = spot(p, small);
  const pad = Math.max(1.2, 0.6 * p.view.scale);
  const flat = Math.cos(p.view.tilt);
  ctx.fillStyle = fade(palette.light.dark > 0.5 ? '#0c1534' : '#6f86b4', 0.62);
  const steps = Math.floor(small.long / STEP_M);
  for (let k = 0; k <= steps; k += 1) {
    const along = k * STEP_M - small.long / 2;
    const wander = Math.sin(k * 0.42 + small.tone * 6) * 2.2;
    const foot = at(along, wander + (k % 2 === 0 ? 0.8 : -0.8));
    dot(ctx, foot.x, foot.y, pad, pad * flat);
    if (pad < 1.6) continue;
    const ahead = at(along + 1, wander + (k % 2 === 0 ? 0.8 : -0.8));
    const [dx, dy] = [(ahead.x - foot.x) * 0.72, (ahead.y - foot.y) * 0.72];
    for (const toe of [-0.75, 0, 0.75])
      dot(ctx, foot.x + dx - dy * toe, foot.y + dy + dx * toe, pad * 0.42);
  }
}

function paintFence(ctx: Ink, p: Projector, small: DrawnSmall, palette: MapPalette): void {
  const at = spot(p, small);
  const tall = 1.1 * BIG;
  const bays = Math.max(3, Math.round(small.long / 2.6));
  /* One bay is down. Nobody has said who leaned on it. */
  const down = Math.floor(small.tone * bays);
  const post = (k: number, up = 0) => at((k / bays - 0.5) * small.long, 0, up);
  ctx.lineCap = 'round';
  const line = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    colour: string,
    wide: number,
  ): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  const wood = palette.lit('#8a6647', 0.95);
  const wide = Math.max(1, 0.3 * p.view.scale);
  for (let k = 0; k < bays; k += 1) {
    const [from, to] = k === down ? [0.72, 0.1] : [0.72, 0.72];
    line(post(k, tall * from), post(k + 1, tall * to), wood, wide);
    if (k !== down) line(post(k, tall * 0.38), post(k + 1, tall * 0.38), wood, wide);
    if (palette.snowy && k !== down)
      line(post(k, tall * 0.86), post(k + 1, tall * 0.86), palette.tokens.snow, wide * 0.9);
  }
  for (let k = 0; k <= bays; k += 1) line(post(k), post(k, tall), wood, wide * 1.35);
}

function paintBins(ctx: Ink, p: Projector, small: DrawnSmall, palette: MapPalette): void {
  const at = spot(p, { ...small, turn: small.turn * 0.2 });
  const count = small.tone < 0.45 ? 2 : 3;
  const w = 0.95 * BIG * p.view.scale;
  const h = 1.25 * BIG * p.rise;
  ctx.fillStyle = palette.tokens.shadow;
  const under = at(((count - 1) / 2) * 1.8, 0);
  dot(ctx, under.x + w * 0.3, under.y, w * count * 0.72, w * 0.42);
  for (let k = 0; k < count; k += 1) {
    const foot = at(k * 1.8, k === 1 ? 0.5 : 0);
    const colour = BINS[(k + Math.floor(small.tone * 7)) % BINS.length] ?? BINS[0];
    ctx.fillStyle = palette.lit(colour, 0.92);
    ctx.beginPath();
    ctx.moveTo(foot.x - w * 0.4, foot.y);
    ctx.lineTo(foot.x + w * 0.4, foot.y);
    ctx.lineTo(foot.x + w * 0.5, foot.y - h);
    ctx.lineTo(foot.x - w * 0.5, foot.y - h);
    ctx.fill();
    ctx.fillStyle = palette.snowy ? palette.tokens.snow : palette.lit(colour, 1.15);
    dot(ctx, foot.x, foot.y - h, w * 0.58, w * 0.26);
  }
}

/** Three balls of snow on their side, a hat over the eyes and a carrot at the sky. */
function paintSnowman(ctx: Ink, p: Projector, small: DrawnSmall, palette: MapPalette): void {
  if (!palette.snowy) return;
  const { scale } = p.view;
  const at = spot(p, { ...small, turn: 0.12 });
  const ball = (along: number, r: number): { x: number; y: number; r: number } => {
    const { x, y } = at(along, 0);
    return { x, y: y - r * scale * 0.7, r: r * scale };
  };
  const body = [ball(-2.5, 1.75), ball(0, 1.35), ball(2, 1.05)];
  ctx.fillStyle = palette.tokens.shadow;
  const under = at(0, 0.5);
  dot(ctx, under.x, under.y, 4.2 * scale, 1.2 * scale);
  for (const { x, y, r } of body) {
    ctx.fillStyle = palette.tokens.snowShade;
    dot(ctx, x, y, r);
    ctx.fillStyle = palette.tokens.snow;
    dot(ctx, x - r * 0.14, y - r * 0.18, r * 0.8);
  }
  const [, middle, head] = body;
  if (middle === undefined || head === undefined) return;
  ctx.fillStyle = palette.lit('#d8432f');
  ctx.fillRect(head.x - head.r * 1.15, head.y - head.r * 0.75, head.r * 0.5, head.r * 1.6);
  ctx.fillStyle = palette.lit('#ef8a2c', 1.1);
  ctx.beginPath();
  ctx.moveTo(head.x - head.r * 0.1, head.y - head.r * 0.6);
  ctx.lineTo(head.x + head.r * 0.2, head.y - head.r * 1.75);
  ctx.lineTo(head.x + head.r * 0.42, head.y - head.r * 0.55);
  ctx.fill();
  ctx.fillStyle = palette.lit('#2b2f45');
  ctx.save();
  ctx.translate(head.x + head.r * 0.95, head.y);
  ctx.rotate(0.12);
  ctx.fillRect(-head.r * 0.25, -head.r * 1.05, head.r * 0.3, head.r * 2.1);
  ctx.fillRect(0, -head.r * 0.65, head.r * 1.05, head.r * 1.3);
  ctx.restore();
}

export function paintSmall(ctx: Ink, p: Projector, small: DrawnSmall, palette: MapPalette): void {
  if (small.kind === 'fence') paintFence(ctx, p, small, palette);
  if (small.kind === 'bins') paintBins(ctx, p, small, palette);
  if (small.kind === 'snowman') paintSnowman(ctx, p, small, palette);
}
