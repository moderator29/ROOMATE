/**
 * The guide's own small drawings, on a canvas: the player as a raccoon's
 * head, a pin, a parked car, and the print the trail is made of.
 *
 * Sizes are in the canvas's own pixels, so each draws the same on the mini
 * map and on a texture in the street.
 */

import { GUIDE_MARKER, GUIDE_RIBBON } from '@roomate/content';

const INK = '#0d1730';
const PAPER = '#ffffff';

type Ink = CanvasRenderingContext2D;

function oval(ctx: Ink, x: number, y: number, rx: number, ry: number, turn = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

/** Which way he faces, as a soft fan, then his head: ears, mask and all. */
export function drawYou(
  ctx: Ink,
  x: number,
  y: number,
  size: number,
  heading: number,
  ink: string,
): void {
  const r = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.rotate(heading);
  const fan = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.3);
  fan.addColorStop(0, `${ink}cc`);
  fan.addColorStop(1, `${ink}00`);
  ctx.fillStyle = fan;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r * 2.3, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const head = (grow: number, colour: string): void => {
    ctx.fillStyle = colour;
    for (const side of [-1, 1])
      oval(ctx, side * r * 0.62, -r * 0.62, r * 0.36 + grow, r * 0.4 + grow);
    oval(ctx, 0, r * 0.06, r * 0.94 + grow, r * 0.82 + grow);
  };
  head(r * 0.2, PAPER);
  head(0, '#8b93a3');
  ctx.fillStyle = INK;
  for (const side of [-1, 1]) {
    oval(ctx, side * r * 0.62, -r * 0.6, r * 0.17, r * 0.2);
    oval(ctx, side * r * 0.4, r * 0.02, r * 0.36, r * 0.26, side * 0.35);
  }
  ctx.fillStyle = PAPER;
  for (const side of [-1, 1]) oval(ctx, side * r * 0.36, r * 0.0, r * 0.13, r * 0.13);
  oval(ctx, 0, r * 0.5, r * 0.32, r * 0.22);
  ctx.fillStyle = INK;
  oval(ctx, 0, r * 0.4, r * 0.13, r * 0.1);
  ctx.restore();
}

/** A pin standing on (x, y), its point there. */
export function drawPin(ctx: Ink, x: number, y: number, height: number, colour: string): void {
  const r = height * 0.34;
  ctx.save();
  ctx.translate(x, y);
  const shape = (grow: number): void => {
    ctx.beginPath();
    ctx.arc(0, -height + r, r + grow, Math.PI * 0.86, Math.PI * 0.14);
    ctx.quadraticCurveTo(r * 0.5, -height * 0.24, 0, grow * 1.2);
    ctx.quadraticCurveTo(
      -r * 0.5,
      -height * 0.24,
      -(r + grow) * 0.905,
      -height + r + (r + grow) * 0.426,
    );
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = PAPER;
  shape(height * 0.07);
  ctx.fillStyle = colour;
  shape(0);
  ctx.fillStyle = PAPER;
  oval(ctx, 0, -height + r, r * 0.42, r * 0.42);
  ctx.restore();
}

/** How far it is to a pin, on a card under its point. */
export function drawFar(ctx: Ink, x: number, top: number, words: string): void {
  const { textPx, heightPx } = GUIDE_MARKER.label;
  ctx.save();
  ctx.font = `700 ${String(textPx)}px 'Mona Sans', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const wide = ctx.measureText(words).width + textPx * 0.8;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.roundRect(x - wide / 2, top, wide, heightPx, heightPx * 0.32);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText(words, x, top + heightPx * 0.53);
  ctx.restore();
}

/** The pin's stand-in at the map's edge: a disc with its point towards the place. */
export function drawPointer(
  ctx: Ink,
  x: number,
  y: number,
  size: number,
  towards: number,
  colour: string,
): void {
  const r = size * 0.36;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(towards);
  const shape = (grow: number, fill: string): void => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, r + grow, -Math.PI * 0.22, Math.PI * 1.22);
    ctx.lineTo(0, -size * 0.66 - grow * 1.3);
    ctx.closePath();
    ctx.fill();
  };
  shape(size * 0.13, PAPER);
  shape(0, colour);
  ctx.fillStyle = PAPER;
  oval(ctx, 0, 0, r * 0.4, r * 0.4);
  ctx.restore();
}

/** A small arrowhead on the map's rim: north. */
export function drawTick(
  ctx: Ink,
  x: number,
  y: number,
  size: number,
  towards: number,
  colour: string,
  halo: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(towards);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.55);
  ctx.lineTo(size * 0.45, size * 0.5);
  ctx.lineTo(0, size * 0.25);
  ctx.lineTo(-size * 0.45, size * 0.5);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = halo;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

/** A car from above, nose along `heading` (radians clockwise from up). `trim` is its rim and its glass. */
export function drawCar(
  ctx: Ink,
  x: number,
  y: number,
  size: number,
  heading: number,
  colour: string,
  trim: string,
): void {
  const w = size * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  const body = (grow: number, fill: string): void => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(-w / 2 - grow, -size / 2 - grow, w + grow * 2, size + grow * 2, w * 0.36 + grow);
    ctx.fill();
  };
  body(size * 0.09, trim);
  body(0, colour);
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.roundRect(-w * 0.36, -size * 0.2, w * 0.72, size * 0.17, w * 0.1);
  ctx.roundRect(-w * 0.32, size * 0.22, w * 0.64, size * 0.12, w * 0.08);
  ctx.fill();
  ctx.restore();
}

/** The palm and five fingers of his print, toes up, filling two thirds of a square. */
function pawShape(ctx: Ink, size: number, grow: number): void {
  const at = (share: number): number => share * size;
  oval(ctx, at(0.5), at(0.66), at(0.165 + grow), at(0.15 + grow));
  const toes = [
    [0.27, 0.53, -0.8],
    [0.35, 0.34, -0.32],
    [0.5, 0.26, 0],
    [0.65, 0.34, 0.32],
    [0.73, 0.53, 0.8],
  ] as const;
  for (const [x, y, turn] of toes) {
    oval(ctx, at(x), at(y), at(0.052 + grow), at(0.095 + grow), turn);
  }
}

/** His print, white where it is. */
export function drawPrint(ctx: Ink, size: number): void {
  ctx.fillStyle = PAPER;
  pawShape(ctx, size, 0);
}

/** A piece of the band of light down the lane: its edges, its fill, and one pointer the way it runs. */
export function drawBand(ctx: Ink, size: number): void {
  const { across, pointer, widthM } = GUIDE_RIBBON;
  const { edge, fill, edgeShare, softShare } = across;
  const strip = ctx.createLinearGradient(0, 0, size, 0);
  const stops = [
    [0, 0],
    [softShare, edge],
    [edgeShare, edge],
    [edgeShare + softShare * 2, fill * 1.6],
    [0.3, fill],
  ] as const;
  for (const [at, strength] of stops) {
    const ink = `rgba(255, 255, 255, ${String(Math.min(1, strength))})`;
    strip.addColorStop(at, ink);
    strip.addColorStop(1 - at, ink);
  }
  ctx.fillStyle = strip;
  ctx.fillRect(0, 0, size, size);
  /* Drawn as long as it is wide on the road, whatever the piece's own length is. */
  const long = (widthM / pointer.everyM) * size;
  ctx.strokeStyle = `rgba(255, 255, 255, ${String(pointer.opacity)})`;
  ctx.lineWidth = size * 0.07;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.32, size / 2 + long * 0.12);
  ctx.lineTo(size * 0.5, size / 2 - long * 0.12);
  ctx.lineTo(size * 0.68, size / 2 + long * 0.12);
  ctx.stroke();
}

/** A soft round light, strongest at the middle. */
export function drawGlow(ctx: Ink, size: number): void {
  const half = size / 2;
  const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  glow.addColorStop(0.45, 'rgba(255, 255, 255, 0.45)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
}

/** Light round a door: a tall soft panel, brightest at the threshold. */
export function drawDoorLight(ctx: Ink, size: number): void {
  const across = ctx.createLinearGradient(0, 0, size, 0);
  across.addColorStop(0, 'rgba(255, 255, 255, 0)');
  across.addColorStop(0.25, 'rgba(255, 255, 255, 1)');
  across.addColorStop(0.75, 'rgba(255, 255, 255, 1)');
  across.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'destination-in';
  const up = ctx.createLinearGradient(0, 0, 0, size);
  up.addColorStop(0, 'rgba(255, 255, 255, 0)');
  up.addColorStop(0.3, 'rgba(255, 255, 255, 0.45)');
  up.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = up;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
}

/** A raccoon's raised palm on a red disc: wait. */
export function drawHand(ctx: Ink, size: number, red: string): void {
  const half = size / 2;
  ctx.fillStyle = PAPER;
  oval(ctx, half, half, half * 0.96, half * 0.96);
  ctx.fillStyle = red;
  oval(ctx, half, half, half * 0.86, half * 0.86);
  ctx.fillStyle = PAPER;
  pawShape(ctx, size, 0.012);
}
