/**
 * A brand's mark, drawn as SVG out of its own shapes and colours.
 *
 * The client paints this into a canvas texture for a sign face, a cup, a
 * menu board or a bag; the brand board in `tools/brands/` lays every mark
 * out on one sheet for review. One drawing, everywhere: a mark is never
 * redrawn by hand in a second place, so the sign and the cup cannot drift.
 *
 * Pure string building. Numbers are rounded to two places so the output is
 * the same on every machine and diffs stay readable.
 */

import type { Brand, BrandPalette, MarkShape } from './types.js';

function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function shapeSvg(shape: MarkShape, palette: BrandPalette): string {
  const fill = palette[shape.fill];
  switch (shape.shape) {
    case 'circle':
      return `<circle cx="${n(shape.cx)}" cy="${n(shape.cy)}" r="${n(shape.r)}" fill="${fill}"/>`;
    case 'ring':
      return `<circle cx="${n(shape.cx)}" cy="${n(shape.cy)}" r="${n(shape.r)}" fill="none" stroke="${fill}" stroke-width="${n(shape.width)}"/>`;
    case 'rect': {
      const cx = shape.x + shape.w / 2;
      const cy = shape.y + shape.h / 2;
      const turn =
        shape.rotate === undefined ? '' : ` transform="rotate(${n(shape.rotate)} ${n(cx)} ${n(cy)})"`;
      const round = shape.rx === undefined ? '' : ` rx="${n(shape.rx)}"`;
      return `<rect x="${n(shape.x)}" y="${n(shape.y)}" width="${n(shape.w)}" height="${n(shape.h)}"${round} fill="${fill}"${turn}/>`;
    }
    case 'polygon':
      return `<polygon points="${shape.points.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" fill="${fill}"/>`;
  }
}

/**
 * The mark as a standalone SVG document, 100 x 100.
 *
 * `background` puts the brand's paper behind it, which is how it sits on a
 * menu or a bag; without it the mark is transparent, for a sign whose face
 * is already the brand's colour.
 */
export function markSvg(brand: Brand, options: { readonly background?: boolean } = {}): string {
  const ground =
    options.background === true
      ? `<rect width="100" height="100" fill="${brand.palette.paper}"/>`
      : '';
  const body = brand.mark.shapes.map((shape) => shapeSvg(shape, brand.palette)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${brand.name}">${ground}${body}</svg>`;
}
