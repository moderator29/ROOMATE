/**
 * The guide's own small drawings, on a canvas: the player as a raccoon's
 * head, a pin, a parked car, and the print the trail is made of.
 *
 * Sizes are in the canvas's own pixels, so each draws the same on the mini
 * map and on a texture in the street.
 */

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

/** A car from above, nose along `heading` (radians clockwise from up). */
export function drawCar(
  ctx: Ink,
  x: number,
  y: number,
  size: number,
  heading: number,
  colour: string,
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
  body(size * 0.09, PAPER);
  body(0, colour);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(-w * 0.36, -size * 0.2, w * 0.72, size * 0.17, w * 0.1);
  ctx.roundRect(-w * 0.32, size * 0.22, w * 0.64, size * 0.12, w * 0.08);
  ctx.fill();
  ctx.restore();
}

/** Rubs chalk out of what is drawn, the same grains every time. */
function wear(ctx: Ink, size: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  let seed = 7;
  const roll = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let k = 0; k < 900; k += 1) {
    ctx.globalAlpha = 0.25 + roll() * 0.6;
    const r = size * (0.003 + roll() * roll() * 0.013);
    oval(ctx, roll() * size, roll() * size, r * (1 + roll()), r, roll() * Math.PI);
  }
  ctx.restore();
}

/** One print, going up the canvas: a raccoon's hand of five on foot, a chevron at the wheel, in worn chalk. */
export function drawPrint(ctx: Ink, size: number, kind: 'foot' | 'drive', ink: string): void {
  const at = (share: number): number => share * size;
  if (kind === 'drive') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const chevron = (width: number, colour: string): void => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = at(width);
      ctx.beginPath();
      ctx.moveTo(at(0.18), at(0.66));
      ctx.lineTo(at(0.5), at(0.34));
      ctx.lineTo(at(0.82), at(0.66));
      ctx.stroke();
    };
    chevron(0.26, PAPER);
    chevron(0.16, ink);
    wear(ctx, size);
    return;
  }
  const paw = (grow: number, colour: string): void => {
    ctx.fillStyle = colour;
    oval(ctx, at(0.5), at(0.68), at(0.2 + grow), at(0.17 + grow));
    const toes = [
      [0.21, 0.5, -0.75],
      [0.32, 0.29, -0.3],
      [0.5, 0.21, 0],
      [0.68, 0.29, 0.3],
      [0.79, 0.5, 0.75],
    ] as const;
    for (const [x, y, turn] of toes)
      oval(ctx, at(x), at(y), at(0.066 + grow), at(0.12 + grow), turn);
  };
  paw(0.045, PAPER);
  paw(0, ink);
  wear(ctx, size);
}
