/**
 * The figure on the pedestrian lights: a raccoon, as everybody on the street
 * is. He stands on red and strides on the white walk light, ears up and tail behind him,
 * white on black so the lens's own colour lights him.
 */

/** The square he is drawn in, in his own units. */
const SQUARE = 64;
const LIT = '#ffffff';
const DARK = '#000000';

/** Draws him over a whole square of `size` pixels. */
export function drawSignalFigure(
  g: CanvasRenderingContext2D,
  size: number,
  walking: boolean,
): void {
  g.save();
  g.scale(size / SQUARE, size / SQUARE);
  g.fillStyle = DARK;
  g.fillRect(0, 0, SQUARE, SQUARE);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const line = (
    colour: string,
    width: number,
    points: readonly (readonly [number, number])[],
  ): void => {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.beginPath();
    points.forEach(([x, y], i) => {
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    });
    g.stroke();
  };
  const blob = (colour: string, x: number, y: number, wide: number, high: number): void => {
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(x, y, wide, high, 0, 0, Math.PI * 2);
    g.fill();
  };

  /* The tail first: it is behind him, thick, with two dark rings. */
  const tail = walking
    ? ([
        [36, 44],
        [46, 44],
        [54, 35],
      ] as const)
    : ([
        [36, 48],
        [46, 49],
        [52, 40],
      ] as const);
  line(LIT, 9, tail);
  const [, bend, tip] = tail;
  for (const share of [0.15, 0.62]) {
    const [x, y] = [bend[0] + (tip[0] - bend[0]) * share, bend[1] + (tip[1] - bend[1]) * share];
    const [dx, dy] = [(tip[1] - bend[1]) * 0.42, (bend[0] - tip[0]) * 0.42];
    line(DARK, 2.4, [
      [x - dx, y - dy],
      [x + dx, y + dy],
    ]);
  }

  /* Legs and arms, short and stout. */
  if (walking) {
    line(LIT, 7, [
      [28, 47],
      [18, 58],
    ]);
    line(LIT, 7, [
      [33, 47],
      [41, 58],
    ]);
    line(LIT, 5.5, [
      [25, 35],
      [14, 39],
    ]);
    line(LIT, 5.5, [
      [36, 35],
      [44, 30],
    ]);
  } else {
    line(LIT, 7, [
      [27, 48],
      [27, 59],
    ]);
    line(LIT, 7, [
      [36, 48],
      [36, 59],
    ]);
    line(LIT, 5.5, [
      [24, 35],
      [19, 46],
    ]);
    line(LIT, 5.5, [
      [39, 35],
      [44, 45],
    ]);
  }
  blob(LIT, 31.5, 41, 8.5, 11);

  /* The head: broad, two ears, and the mask that says who he is. */
  const [hx, hy] = walking ? [28.5, 19] : [31.5, 19];
  for (const side of [-1, 1]) blob(LIT, hx + side * 9.8, hy - 9, 4.8, 5.6);
  blob(LIT, hx, hy, 14, 11.5);
  line(DARK, 2.6, [
    [hx - 5, hy - 0.5],
    [hx + 5, hy - 0.5],
  ]);
  for (const side of [-1, 1]) {
    g.fillStyle = DARK;
    g.beginPath();
    g.ellipse(hx + side * 6.8, hy + 0.6, 5.6, 3.8, side * 0.35, 0, Math.PI * 2);
    g.fill();
    blob(LIT, hx + side * 5.6, hy + 0.2, 1.5, 1.6);
  }
  blob(DARK, hx, hy + 6.6, 1.9, 1.4);
  g.restore();
}
