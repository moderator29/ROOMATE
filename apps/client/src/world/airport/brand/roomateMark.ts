/**
 * ROOMATE's own mark, painted on a canvas: the airline's name in the brand's
 * rounded face with the gold crown over its first O, and the app icon's
 * ring under a crown. The aircraft paint, the headrest covers and the
 * bulkhead panels all paint from here, so the airline is one brand
 * everywhere it appears (`content/flight/livery.ts`).
 *
 * Drawn in the canvas's current transform with "up" as minus y, so a caller
 * that mirrors the canvas (the left side of a fuselage) gets the mark the
 * right way round on the model.
 */

/** The brand's display face, as the wordmark sets it. */
const FACE = '"Baloo 2", "Nunito", system-ui, sans-serif';

/** The icon's crown: five points on a band, in a 100 by 80 box with its base at y 80. */
function crownPath(g: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  const s = w / 100;
  const p = (px: number, py: number): [number, number] => [x + (px - 50) * s, y + (py - 80) * s];
  g.beginPath();
  g.moveTo(...p(9, 62));
  g.lineTo(...p(3, 16));
  g.lineTo(...p(30, 34));
  g.lineTo(...p(50, 4));
  g.lineTo(...p(70, 34));
  g.lineTo(...p(97, 16));
  g.lineTo(...p(91, 62));
  g.closePath();
  g.moveTo(...p(8, 66));
  g.lineTo(...p(92, 66));
  g.lineTo(...p(92, 80));
  g.lineTo(...p(8, 80));
  g.closePath();
}

/**
 * The crown on its own: centred on x, its base on y, `w` wide. Pearl dots
 * on the three tall points when there is room for them to read.
 */
export function paintCrown(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  fill: string,
  pearl: string | null = null,
): void {
  g.fillStyle = fill;
  crownPath(g, x, y, w);
  g.fill();
  if (pearl === null || w < 18) return;
  const s = w / 100;
  g.fillStyle = pearl;
  for (const [px, py, r] of [
    [14, 26, 6],
    [50, 22, 8],
    [86, 26, 6],
  ] as const) {
    g.beginPath();
    g.arc(x + (px - 50) * s, y + (py - 80) * s, r * s, 0, Math.PI * 2);
    g.fill();
  }
}

/**
 * The icon's mark: a thick gold ring with the crown sat on it, tilted a
 * little, as the app icon has it. `size` is the ring's outer diameter.
 */
export function paintRingMark(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  ring: string,
  inner: string,
  pearl: string | null = null,
): void {
  const r = size / 2;
  g.fillStyle = ring;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = inner;
  g.beginPath();
  g.arc(x, y, r * 0.58, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.translate(x + r * 0.05, y - r * 0.72);
  g.rotate(-0.14);
  paintCrown(g, 0, 0, size * 0.78, ring, pearl);
  g.restore();
}

export interface WordmarkPaint {
  /** Cap height of the letters, in canvas pixels. */
  readonly height: number;
  readonly fill: string;
  /** A deep bevel under the letters; none for a flat print. */
  readonly deep?: string | null;
  /** The crown over the first O; none to leave it off. */
  readonly crown?: string | null;
  /** A small word set after the name in the same face. */
  readonly subtitle?: { readonly text: string; readonly fill: string } | null;
}

/** The font for a cap height: Baloo's caps stand about 0.7 of its size. */
function font(capHeight: number): string {
  return `700 ${Math.round(capHeight / 0.7).toString()}px ${FACE}`;
}

/**
 * "ROOMATE", left end on x and the middle of the caps on y. Returns the
 * width it took, subtitle included.
 */
export function paintWordmark(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  paint: WordmarkPaint,
): number {
  const h = paint.height;
  g.save();
  g.font = font(h);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  const base = y + h / 2;
  if (paint.deep !== undefined && paint.deep !== null) {
    g.fillStyle = paint.deep;
    g.fillText(text, x, base + h * 0.08);
  }
  g.fillStyle = paint.fill;
  g.fillText(text, x, base);
  const width = g.measureText(text).width;
  if (paint.crown !== undefined && paint.crown !== null && text.length > 1) {
    const before = g.measureText(text.slice(0, 1)).width;
    const o = g.measureText(text.slice(1, 2)).width;
    paintCrown(g, x + before + o / 2, y - h * 0.56, o * 0.9, paint.crown);
  }
  let used = width;
  if (paint.subtitle !== undefined && paint.subtitle !== null) {
    const sub = h * 0.62;
    g.font = font(sub);
    g.fillStyle = paint.subtitle.fill;
    const gap = h * 0.28;
    g.fillText(paint.subtitle.text, x + width + gap, base);
    used = width + gap + g.measureText(paint.subtitle.text).width;
  }
  g.restore();
  return used;
}

/** The width "ROOMATE" (and its subtitle) will take, without painting it. */
export function wordmarkWidth(
  g: CanvasRenderingContext2D,
  text: string,
  paint: WordmarkPaint,
): number {
  g.save();
  g.font = font(paint.height);
  let width = g.measureText(text).width;
  if (paint.subtitle !== undefined && paint.subtitle !== null) {
    const gap = paint.height * 0.28;
    g.font = font(paint.height * 0.62);
    width += gap + g.measureText(paint.subtitle.text).width;
  }
  g.restore();
  return width;
}

/**
 * Runs `repaint` once the brand face has loaded, if it was not loaded when
 * the canvas was first painted: a canvas does not wait for a web font, and
 * the name would otherwise stay in the fallback face.
 */
export function whenBrandFaceLoads(repaint: () => void): void {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const spec = '700 48px "Baloo 2"';
  if (document.fonts.check(spec)) return;
  document.fonts
    .load(spec)
    .then((faces) => {
      if (faces.length > 0) repaint();
    })
    .catch(() => undefined);
}
