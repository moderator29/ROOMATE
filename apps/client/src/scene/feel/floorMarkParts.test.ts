/**
 * The marks under a busy raccoon, checked against the three rules the sheet
 * review set: a clear middle, no new colour, and nothing that casts.
 */

import { describe, expect, it } from 'vitest';
import { FLOOR_MARKS, floorMark } from '@roomate/content';
import { floorMarkParts } from './floorMarkParts.ts';

const EVERY = FLOOR_MARKS.map((mark) => mark.id);

describe('floorMarkParts', () => {
  it('draws all fifteen', () => {
    expect(EVERY).toHaveLength(15);
    for (const id of EVERY) expect(floorMarkParts(id).length).toBeGreaterThan(3);
  });

  it.each(EVERY)('%s leaves the middle clear for the raccoon', (id) => {
    const def = floorMark(id);
    const clear = (def.widthMetres / 2) * def.clearCentre;
    for (const part of floorMarkParts(id)) {
      const away = Math.hypot(part.at[0], part.at[2]);
      expect(away).toBeGreaterThanOrEqual(clear - 1e-6);
    }
  });

  it.each(EVERY)('%s stays inside its own footprint', (id) => {
    const radius = floorMark(id).widthMetres / 2;
    for (const part of floorMarkParts(id)) {
      expect(Math.hypot(part.at[0], part.at[2])).toBeLessThanOrEqual(radius * 1.05);
    }
  });

  it.each(EVERY)('%s is painted on the floor and casts nothing', (id) => {
    for (const part of floorMarkParts(id)) {
      expect(part.surface).toBe('soft');
      expect(part.shape.form === 'decal' || part.shape.form === 'disc').toBe(true);
      expect(part.at[1]).toBeGreaterThan(0.011);
      expect(part.at[1]).toBeLessThan(0.03);
    }
  });

  it.each(EVERY)('%s takes its colour and weight from the content table', (id) => {
    const def = floorMark(id);
    for (const part of floorMarkParts(id)) {
      expect(part.colour).toBe(def.colour);
      expect(part.opacity).toBe(def.opacity);
    }
  });

  it('costs one batch per mark: all its parts share a surface, colour and weight', () => {
    for (const id of EVERY) {
      const keys = new Set(
        floorMarkParts(id).map(
          (part) => `${part.surface ?? ''}|${part.colour}|${part.opacity ?? 1}`,
        ),
      );
      expect(keys.size).toBe(1);
    }
  });
});

/*
 * What the marks cost, as a number rather than an adjective.
 *
 * Reported rather than budgeted: each mark merges to one mesh, every piece
 * of it is a flat decal or disc on the `soft` surface, and a flat piece
 * casts no shadow, so a mark on the floor is one draw call and nothing in
 * the shadow pass. This counts the triangles so a change that quietly
 * doubled them would be visible in a diff.
 */
describe('what a mark costs', () => {
  it('counts the triangles of the heaviest mark', () => {
    const counts = FLOOR_MARKS.map((mark) => {
      const parts = floorMarkParts(mark.id);
      /* A disc is a fourteen-sided fan, a decal two triangles. */
      const triangles = parts.reduce(
        (total, part) => total + (part.shape.form === 'disc' ? 14 : 2),
        0,
      );
      return { id: mark.id, triangles };
    });
    const worst = counts.reduce((a, b) => (a.triangles >= b.triangles ? a : b));
    expect(worst.triangles).toBeLessThanOrEqual(260);
  });
});
