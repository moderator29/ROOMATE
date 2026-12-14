/**
 * A street section laid out: where each strip starts and ends (W-18).
 *
 * Pure. The view draws from this, and a layout can ask it where the kerbs
 * are, how wide the whole street is and where a raccoon may walk.
 */

import type { SectionStrip, StreetSectionDef } from '@roomate/content';

export interface PlacedStrip extends SectionStrip {
  /** Offset of the strip's near edge from the street's centre line, metres. */
  readonly from: number;
  readonly to: number;
  readonly centre: number;
}

export interface SectionLayout {
  readonly width: number;
  readonly strips: readonly PlacedStrip[];
  /** Offsets where a raised strip meets one at road level: a kerb line. */
  readonly kerbs: readonly { readonly at: number; readonly raisedSide: 1 | -1 }[];
}

export function sectionWidth(section: StreetSectionDef): number {
  return section.strips.reduce((sum, one) => sum + one.width, 0);
}

export function layoutSection(section: StreetSectionDef): SectionLayout {
  const width = sectionWidth(section);
  let cursor = -width / 2;
  const strips: PlacedStrip[] = section.strips.map((one) => {
    const from = cursor;
    cursor += one.width;
    return { ...one, from, to: cursor, centre: (from + cursor) / 2 };
  });
  const kerbs: { at: number; raisedSide: 1 | -1 }[] = [];
  for (let i = 0; i < strips.length - 1; i += 1) {
    const a = strips[i];
    const b = strips[i + 1];
    if (a === undefined || b === undefined || a.raised === b.raised) continue;
    kerbs.push({ at: a.to, raisedSide: a.raised ? -1 : 1 });
  }
  return { width, strips, kerbs };
}

/** Evenly spaced positions along a street of `length`, centred, `every` metres apart. */
export function rhythm(length: number, every: number, phase = 0.5): number[] {
  if (every <= 0 || length <= 0) return [];
  const count = Math.max(1, Math.floor(length / every));
  const start = -((count - 1) * every) / 2 + (phase - 0.5) * every;
  return Array.from({ length: count }, (_, i) => start + i * every).filter(
    (at) => Math.abs(at) <= length / 2 - 0.5,
  );
}

/** A count per hundred metres, spread along the street. */
export function spread(length: number, per100: number, phase = 0.5): number[] {
  const count = Math.round((length / 100) * per100);
  if (count <= 0) return [];
  return rhythm(length, length / count, phase);
}

/** The strip under an offset from the centre line, if the offset is in the street. */
export function stripAt(layout: SectionLayout, offset: number): PlacedStrip | undefined {
  return layout.strips.find((one) => offset >= one.from && offset < one.to);
}

/** Total width a raccoon can walk on, metres. */
export function footwayWidth(section: StreetSectionDef): number {
  return section.strips
    .filter((one) => one.kind === 'pavement' || one.kind === 'paved-band')
    .reduce((sum, one) => sum + one.width, 0);
}
