import { describe, expect, it } from 'vitest';
import {
  DISTRICT_SECTIONS,
  RECS_SURFACES,
  SECTION_KERB,
  STREET_SECTIONS,
  streetSection,
} from '@roomate/content';
import { footwayWidth, layoutSection, rhythm, sectionWidth, spread, stripAt } from './sections.js';

describe('the street sections', () => {
  it('names four to six sections and the ones the recommendation lists', () => {
    const ids = STREET_SECTIONS.map((one) => one.id);
    for (const wanted of [
      'boulevard',
      'high-street',
      'estate-road',
      'pedestrian-street',
      'country-lane',
    ]) {
      expect(ids).toContain(wanted);
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every district a main and a side section that exist', () => {
    for (const [district, pick] of Object.entries(DISTRICT_SECTIONS)) {
      expect(streetSection(pick.main), `${district} main`).toBeDefined();
      expect(streetSection(pick.side), `${district} side`).toBeDefined();
    }
  });

  it('uses every section somewhere', () => {
    const used = new Set(
      Object.values(DISTRICT_SECTIONS).flatMap((pick) => [pick.main, pick.side]),
    );
    for (const section of STREET_SECTIONS) expect(used.has(section.id), section.id).toBe(true);
  });

  it('matches the widths the district kit cards rule', () => {
    const width = (id: string): number => {
      const section = streetSection(id);
      if (section === undefined) throw new Error(id);
      return sectionWidth(section);
    };
    expect(width('high-street')).toBeCloseTo(18, 5);
    expect(width('residential-street')).toBeCloseTo(14, 5);
    expect(width('old-lane')).toBeCloseTo(10, 5);
    expect(width('boulevard')).toBeGreaterThanOrEqual(30);
  });

  it('gives no two sections the same strips', () => {
    const shapes = STREET_SECTIONS.map((one) =>
      one.strips.map((s) => `${s.kind}:${s.width}`).join('|'),
    );
    expect(new Set(shapes).size).toBe(shapes.length);
  });

  it('keeps every footway wide enough to walk, on a surface that exists', () => {
    for (const section of STREET_SECTIONS) {
      for (const one of section.strips) {
        expect(RECS_SURFACES[one.surface], `${section.id} ${one.surface}`).toBeDefined();
        if (one.kind === 'pavement') {
          expect(one.width, `${section.id} footway`).toBeGreaterThanOrEqual(
            SECTION_KERB.minFootway,
          );
        }
      }
      expect(footwayWidth(section), section.id).toBeGreaterThan(0);
    }
  });

  it('puts a kerb wherever a raised strip meets the road, and nowhere else', () => {
    const boulevard = streetSection('boulevard');
    const lane = streetSection('country-lane');
    const pedestrian = streetSection('pedestrian-street');
    if (boulevard === undefined || lane === undefined || pedestrian === undefined)
      throw new Error('missing');
    /* Verge to carriageway, carriageway to median, and back: four kerb lines. */
    expect(layoutSection(boulevard).kerbs).toHaveLength(4);
    expect(layoutSection(lane).kerbs).toHaveLength(0);
    expect(layoutSection(pedestrian).kerbs).toHaveLength(0);
  });

  it('keeps vehicles off a street that has no carriageway, and the reverse', () => {
    for (const section of STREET_SECTIONS) {
      const road = section.strips.some((one) => one.kind === 'carriageway');
      expect(road, section.id).toBe(section.vehicles);
    }
  });

  it('lays strips edge to edge about the centre line', () => {
    for (const section of STREET_SECTIONS) {
      const layout = layoutSection(section);
      expect(layout.strips[0]?.from).toBeCloseTo(-layout.width / 2, 6);
      expect(layout.strips[layout.strips.length - 1]?.to).toBeCloseTo(layout.width / 2, 6);
      expect(stripAt(layout, 0)).toBeDefined();
      expect(stripAt(layout, layout.width)).toBeUndefined();
    }
  });

  it('spaces furniture on a rhythm inside the street', () => {
    expect(rhythm(100, 25)).toHaveLength(4);
    expect(rhythm(100, 0)).toHaveLength(0);
    for (const at of rhythm(60, 14)) expect(Math.abs(at)).toBeLessThanOrEqual(30);
    expect(spread(100, 4)).toHaveLength(4);
    expect(spread(50, 0)).toHaveLength(0);
  });
});
