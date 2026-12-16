import { describe, expect, it } from 'vitest';
import { BANNER_ART, STREET_BANNERS, bannerArt, brandById } from '@roomate/content';
import { MARKET_ROW_BANNERS } from '../marketRow.ts';
import { artFormats } from './bannerPlan.ts';
import { BANNER_CELL, packBanners } from './bannerTextures.ts';

describe('the street banners', () => {
  const { faces, pieces, wires } = MARKET_ROW_BANNERS;
  const of = (format: string) => faces.filter((face) => face.format === format);

  it('hangs pairs on lamp columns, but not on every column', () => {
    const poles = of('pole');
    expect(poles.length).toBeGreaterThan(16);
    expect(poles.length % 2).toBe(0);
    for (const face of poles) expect(face.twoSided).toBe(true);
  });

  it('strings overhead banners across the Row, under the wire and over the traffic', () => {
    expect(wires.length).toBeGreaterThanOrEqual(3);
    for (const face of of('hang')) {
      expect(face.z).toBeGreaterThan(17);
      expect(face.z).toBeLessThan(35);
      /* A bus is about 3.4 m tall: the panels hang well clear of it. */
      expect(face.y - face.height / 2).toBeGreaterThan(5);
    }
  });

  it('hangs tall lit banners on some fronts and lit signs on some roofs', () => {
    expect(of('facade').length).toBeGreaterThan(3);
    expect(of('board').length).toBeGreaterThan(STREET_BANNERS.billboards.length);
    for (const face of of('facade')) {
      expect(face.finish).toBe('lit');
      expect(face.y - face.height / 2).toBeGreaterThan(6);
    }
    expect(pieces.some((piece) => piece.lit)).toBe(true);
  });

  it('only ever shows art that exists, and every advert names a real business', () => {
    for (const face of faces) expect(bannerArt(face.art)).toBeDefined();
    for (const art of BANNER_ART) {
      if (art.kind === 'brand') expect(brandById(art.brandId)).toBeDefined();
    }
  });

  it('fits every face it needs into the atlas', () => {
    const wanted = artFormats(faces);
    const cells = packBanners(wanted);
    expect(cells.size).toBe(wanted.length);
    for (const cell of cells.values()) expect(cell.y + cell.h).toBeLessThanOrEqual(2048);
    expect(BANNER_CELL.pole.h).toBeGreaterThan(BANNER_CELL.pole.w);
  });
});
