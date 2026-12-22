/**
 * The few strokes every landmark is drawn with.
 *
 * A landmark is drawn in its own box: 100 units tall and as wide as it needs,
 * foot at 0, up is minus y, lit from the left like the city it stands in.
 */

import { mix, roomsLit, type MapPalette } from '../colours.ts';

export type Point = readonly [x: number, y: number];
export type Ink = CanvasRenderingContext2D;

export interface Brush {
  readonly ctx: Ink;
  readonly palette: MapPalette;
  /** A filled shape. `shade` is 1 facing the light, less on the far side. */
  readonly shape: (colour: string, points: readonly Point[], shade?: number) => void;
  readonly oval: (
    colour: string,
    at: Point,
    rx: number,
    ry: number,
    shade?: number,
    turn?: number,
  ) => void;
  /** Round ended strokes: a rope, a rail, a pole. */
  readonly line: (colour: string, width: number, points: readonly Point[], shade?: number) => void;
  /** A curved outline, filled: the caller draws the path. */
  readonly path: (colour: string, trace: (ctx: Ink) => void, shade?: number) => void;
  /** A block with its front to us, its side in the shade and its top in snow. */
  readonly block: (
    wall: string,
    x: number,
    foot: number,
    width: number,
    height: number,
    deep?: number,
    roof?: string,
  ) => void;
  /** Rows of windows on a front; a share of them lit as the hour goes. */
  readonly windows: (
    x: number,
    top: number,
    width: number,
    height: number,
    columns: number,
    rows: number,
    share?: number,
  ) => void;
  /** A light: dull by day, bright in the dark. Its halo is laid with the stamp (`index.ts`). */
  readonly lamp: (colour: string, at: Point, r: number) => void;
  /** Snow lying along the top of something, in winter only. */
  readonly snow: (points: readonly Point[], thick?: number) => void;
}

/** How far a block's side runs across and up for each unit it is deep. */
const SIDE = { x: 0.62, y: -0.34 } as const;

/** What is lit from inside when the rooms are. */
const ROOM_LIGHTS: ReadonlySet<string> = new Set(['#ffdf9e', '#ffd98c', '#ffd27a']);

export function brushOn(ctx: Ink, palette: MapPalette): Brush {
  const { night } = palette.light;
  /* A landmark is floodlit: after dark it keeps most of its own colour, and its rooms are lit. */
  const lit = (colour: string, shade = 1): string => {
    if (night > 0.3 && ROOM_LIGHTS.has(colour)) return '#ffcf7d';
    const own = shade < 1 ? mix(colour, '#141a3c', (1 - shade) * 0.9) : colour;
    return night === 0
      ? palette.lit(colour, shade)
      : mix(palette.lit(colour, shade), own, night * 0.62);
  };
  const trace = (points: readonly Point[]): void => {
    ctx.beginPath();
    points.forEach(([x, y], k) => {
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
  };
  const shape: Brush['shape'] = (colour, points, shade = 1) => {
    trace(points);
    ctx.closePath();
    ctx.fillStyle = lit(colour, shade);
    ctx.fill();
  };
  const line: Brush['line'] = (colour, width, points, shade = 1) => {
    trace(points);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = lit(colour, shade);
    ctx.stroke();
  };
  const snow: Brush['snow'] = (points, thick = 3.4) => {
    if (!palette.snowy) return;
    trace(points);
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = palette.tokens.snow;
    ctx.stroke();
  };
  return {
    ctx,
    palette,
    shape,
    line,
    snow,
    oval: (colour, [x, y], rx, ry, shade = 1, turn = 0) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
      ctx.fillStyle = lit(colour, shade);
      ctx.fill();
    },
    path: (colour, draw, shade = 1) => {
      ctx.beginPath();
      draw(ctx);
      ctx.fillStyle = lit(colour, shade);
      ctx.fill();
    },
    block: (wall, x, foot, width, height, deep = 14, roof = '#e8e2d6') => {
      const top = foot - height;
      const sx = deep * SIDE.x;
      const sy = deep * SIDE.y;
      const right = x + width;
      shape(
        wall,
        [
          [right, foot],
          [right + sx, foot + sy],
          [right + sx, top + sy],
          [right, top],
        ],
        0.66,
      );
      shape(
        wall,
        [
          [x, foot],
          [right, foot],
          [right, top],
          [x, top],
        ],
        0.98,
      );
      shape(palette.snowy ? '#fbfdff' : roof, [
        [x, top],
        [right, top],
        [right + sx, top + sy],
        [x + sx, top + sy],
      ]);
    },
    windows: (x, top, width, height, columns, rows, share = 0.55) => {
      const w = width / columns;
      const h = height / rows;
      for (let row = 0; row < rows; row += 1)
        for (let column = 0; column < columns; column += 1) {
          const on =
            ((row * 7 + column * 5 + row * column) % 10) / 10 <
            Math.max(0.06, roomsLit(palette.light) * share * 1.5);
          ctx.fillStyle = on ? '#ffd27a' : lit('#54708c', 0.95);
          ctx.fillRect(x + w * (column + 0.2), top + h * (row + 0.2), w * 0.6, h * 0.62);
        }
    },
    lamp: (colour, [x, y], r) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = night > 0.3 ? colour : lit(colour, 1.05);
      ctx.fill();
    },
  };
}
