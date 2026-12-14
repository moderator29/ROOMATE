import { describe, expect, it } from 'vitest';
import {
  BRANDS,
  contrastRatio,
  flatColours,
  flatInkSlots,
  flatMarkSvg,
  SIGN_CONTRAST_FLOOR,
  SIGN_FACE,
  signAtlas,
  signColours,
  signFaceSlot,
  signSvg,
  signText,
  type FlatUse,
  type MarkShape,
} from './index.js';

const USES: readonly FlatUse[] = ['interface', 'receipt', 'uniform'];

describe('flat marks (R-33)', () => {
  it('keep a figure: a printed backdrop always has something cut out of it', () => {
    for (const brand of BRANDS) {
      const ink = flatInkSlots(brand);
      expect(ink.size, `${brand.id} prints nothing`).toBeGreaterThan(0);
      const [first] = brand.mark.shapes;
      const backdrop =
        first !== undefined &&
        ((first.shape === 'rect' && first.w >= 80 && first.h >= 80) ||
          (first.shape === 'circle' && first.r >= 40));
      if (backdrop && ink.has(first.fill)) {
        const used = new Set(brand.mark.shapes.map((shape) => shape.fill));
        expect(ink.size, `${brand.id} prints its backdrop and everything on it`).toBeLessThan(
          used.size,
        );
      }
    }
  });

  it('draw through a mask of their own, with no NaN, for every use', () => {
    for (const brand of BRANDS) {
      for (const use of USES) {
        const svg = flatMarkSvg(brand, use);
        expect(svg).toContain(`<mask id="flat-${brand.id}-${use}"`);
        expect(svg).toContain(`mask="url(#flat-${brand.id}-${use})"`);
        expect(svg).not.toContain('NaN');
        expect(svg).not.toContain('undefined');
      }
    }
  });

  it('tint with the screen in the interface and print black on white on a receipt', () => {
    const brand = BRANDS[0];
    if (brand === undefined) throw new Error('no brands');
    expect(flatColours(brand, 'interface')).toEqual({ ink: 'currentColor', ground: 'none' });
    expect(flatColours(brand, 'receipt')).toEqual({ ink: '#000000', ground: '#ffffff' });
    expect(flatMarkSvg(brand, 'interface')).not.toContain(
      '<rect width="100" height="100" fill="none"',
    );
  });

  it('stitch a uniform in its own trim on its own cloth', () => {
    for (const brand of BRANDS) {
      const { ink, ground } = flatColours(brand, 'uniform');
      expect(ink).toBe(brand.palette[brand.uniform.trim]);
      expect(ground).toBe(brand.palette[brand.uniform.main]);
    }
  });
});

describe('sign faces (R-33)', () => {
  it('draw by day and by night for every brand, at the face size, with the name', () => {
    for (const brand of BRANDS) {
      for (const time of ['day', 'night'] as const) {
        const svg = signSvg(brand, time);
        expect(svg).toContain(`viewBox="0 0 ${SIGN_FACE.width} ${SIGN_FACE.height}"`);
        expect(svg).not.toContain('NaN');
        expect(svg).not.toContain('undefined');
        const escaped = signText(brand)
          .replace(/&/gu, '&amp;')
          .replace(/</gu, '&lt;')
          .replace(/>/gu, '&gt;');
        expect(svg).toContain(`>${escaped}</text>`);
      }
    }
  });

  it('paint the face in the face slot by day', () => {
    for (const brand of BRANDS) {
      const face = brand.palette[signFaceSlot(brand)];
      expect(signSvg(brand, 'day')).toContain(`fill="${face}"/>`);
    }
  });

  it('change at night only where the light type says the face changes', () => {
    for (const brand of BRANDS) {
      const same = signSvg(brand, 'day') === signSvg(brand, 'night');
      const lit = brand.signage.light === 'face-lit' || brand.signage.light === 'backlit';
      expect(same, `${brand.id} (${brand.signage.light})`).toBe(lit);
    }
  });

  it('use the brand’s case for the name', () => {
    for (const brand of BRANDS) {
      const text = signText(brand);
      if (brand.signage.letterCase === 'upper') expect(text).toBe(brand.name.toUpperCase());
      if (brand.signage.letterCase === 'lower') expect(text).toBe(brand.name.toLowerCase());
      if (brand.signage.letterCase === 'title') expect(text).toBe(brand.name);
    }
  });
});

/** A shape's thinnest dimension in the 100-unit box. Polygons are judged by eye on the board. */
function thickness(shape: MarkShape): number {
  if (shape.shape === 'ring') return shape.width;
  if (shape.shape === 'circle') return shape.r * 2;
  if (shape.shape === 'rect') return Math.min(shape.w, shape.h);
  return Number.POSITIVE_INFINITY;
}

/** The widest run of a shape list across the box, in units. */
function span(shapes: readonly MarkShape[]): number {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const shape of shapes) {
    if (shape.shape === 'polygon') {
      for (const [x, y] of shape.points) {
        xs.push(x);
        ys.push(y);
      }
    } else if (shape.shape === 'rect') {
      xs.push(shape.x, shape.x + shape.w);
      ys.push(shape.y, shape.y + shape.h);
    } else {
      xs.push(shape.cx - shape.r, shape.cx + shape.r);
      ys.push(shape.cy - shape.r, shape.cy + shape.r);
    }
  }
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

/**
 * Readability at 24 px and at thirty metres (creative review, 14 December).
 * Five units of the 100-unit box is just over a pixel at 24 px, and about
 * three centimetres on a 0.6 m fascia mark: the least a stroke can be and
 * still be seen across a street. A hairline is allowed as a detail, never as
 * the figure.
 */
describe('marks read at 24 px and from 30 m', () => {
  const STROKE = 5;
  it('draw the figure in bold shapes: hairlines are at most half of any mark', () => {
    for (const brand of BRANDS) {
      const thin = brand.mark.shapes.filter((shape) => thickness(shape) < STROKE);
      expect(thin.length, `${brand.id} is mostly hairline`).toBeLessThanOrEqual(
        brand.mark.shapes.length / 2,
      );
    }
  });

  it('fill the box: the bold shapes alone span at least two thirds of it', () => {
    for (const brand of BRANDS) {
      const bold = brand.mark.shapes.filter((shape) => thickness(shape) >= STROKE);
      expect(span(bold), `${brand.id} is too small in its box`).toBeGreaterThanOrEqual(66);
    }
  });

  it('never draw a ring thinner than a stroke: an outline is the figure', () => {
    for (const brand of BRANDS) {
      for (const shape of brand.mark.shapes) {
        if (shape.shape === 'ring') {
          expect(shape.width, `${brand.id} has a hairline ring`).toBeGreaterThanOrEqual(STROKE);
        }
      }
    }
  });

  it('keep the five the review named, and their neighbours, in bold strokes only', () => {
    const named = [
      'loud-neighbours',
      'sweat-equity',
      'thin-air',
      'half-measures',
      'short-back',
      'ninth-course',
      'the-long-room',
      'ember-wing',
      'plumb-line',
      'the-short-lease',
    ];
    for (const id of named) {
      const brand = BRANDS.find((entry) => entry.id === id);
      if (brand === undefined) throw new Error(`${id} is not in the bible`);
      for (const shape of brand.mark.shapes) {
        expect(thickness(shape), `${id} still has a hairline`).toBeGreaterThanOrEqual(STROKE);
      }
    }
  });
});

describe('sign names never vanish', () => {
  it('hold the contrast floor against the face, by day and by night, for every brand', () => {
    for (const brand of BRANDS) {
      for (const time of ['day', 'night'] as const) {
        const { textFill, back } = signColours(brand, time);
        expect(
          contrastRatio(textFill, back),
          `${brand.id} at ${time}: ${textFill} on ${back}`,
        ).toBeGreaterThanOrEqual(SIGN_CONTRAST_FLOOR);
      }
    }
  });

  it('light a dark name on a dimmed halo face rather than lose it', () => {
    const room = BRANDS.find((entry) => entry.id === 'the-long-room');
    if (room === undefined) throw new Error('the-long-room is not in the bible');
    expect(room.signage.light).toBe('halo');
    const night = signColours(room, 'night');
    expect(night.textFill).not.toBe(room.palette[room.signage.letters]);
    expect(signSvg(room, 'night')).toContain(`fill="${night.textFill}"`);
  });
});

describe('the sign atlas (R-33)', () => {
  it('fits every brand in one power-of-two texture, no cell overlapping another', () => {
    const atlas = signAtlas(BRANDS);
    const pow2 = (value: number): boolean => Number.isInteger(Math.log2(value));
    expect(pow2(atlas.width) && pow2(atlas.height)).toBe(true);
    expect(atlas.width).toBeLessThanOrEqual(2048);
    expect(atlas.height).toBeLessThanOrEqual(2048);
    expect(atlas.cells.map((cell) => cell.brandId)).toEqual(BRANDS.map((brand) => brand.id));
    const corners = new Set(atlas.cells.map((cell) => `${cell.x},${cell.y}`));
    expect(corners.size).toBe(atlas.cells.length);
    for (const cell of atlas.cells) {
      expect(cell.x + SIGN_FACE.width).toBeLessThanOrEqual(atlas.width);
      expect(cell.y + SIGN_FACE.height).toBeLessThanOrEqual(atlas.height);
      expect(cell.u0).toBeGreaterThanOrEqual(0);
      expect(cell.v0).toBeGreaterThanOrEqual(0);
      expect(cell.u1).toBeLessThanOrEqual(1);
      expect(cell.v1).toBeLessThanOrEqual(1);
      expect(cell.u1 - cell.u0).toBeCloseTo(SIGN_FACE.width / atlas.width);
      expect(cell.v1 - cell.v0).toBeCloseTo(SIGN_FACE.height / atlas.height);
    }
  });

  it('shrinks to the brands it is given, so a district atlas stays small', () => {
    const atlas = signAtlas(BRANDS.slice(0, 3));
    expect(atlas.width).toBe(2048);
    expect(atlas.height).toBe(128);
  });

  it('refuses a list that does not fit rather than drawing outside the texture', () => {
    const many = Array.from({ length: 70 }, () => BRANDS).flat();
    expect(() => signAtlas(many)).toThrow(/split it by district/u);
  });
});
