/**
 * Tower Quay is drawn on the map from its own data and is still being built:
 * nobody can travel there, and nobody downloads it before they play.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  MERIDIAN_SQUARE,
  QUAY_PLAN,
  QUAY_WALK,
  RIVERSIDE_DISTRICTS,
  SEED_PLACES,
  TOWER_QUAY,
  TOWER_QUAY_BLOCKS,
  TOWER_QUAY_ROADS,
} from '@roomate/content';
import { streetHoles } from '@roomate/world';
import { layoutRoads } from '../world/road/layout.ts';
import { recordOf } from './registry.ts';
import { reachable, targetFor } from './travelWorld.ts';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Every module a first visit fetches before any place is opened: what `main.tsx` imports outright. */
function firstLoad(): ReadonlyMap<string, string> {
  const seen = new Map<string, string>();
  const todo = [resolve(SRC, 'main.tsx')];
  for (let file = todo.pop(); file !== undefined; file = todo.pop()) {
    if (seen.has(file) || !existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    seen.set(file, text);
    for (const [, path] of text.matchAll(/(?:from|import)\s+'(\.{1,2}\/[^']+\.tsx?)'/g))
      if (path !== undefined) todo.push(resolve(dirname(file), path));
  }
  return seen;
}

describe('Tower Quay, still being built', () => {
  it('is listed, and its square and its quay walk are not places yet', () => {
    expect(RIVERSIDE_DISTRICTS.find((plot) => plot.id === 'tower-quay')?.status).toBe('listed');
    const rows = SEED_PLACES.filter((place) => place.id === TOWER_QUAY);
    expect(rows.map((place) => place.status)).toEqual(['listed']);
    for (const id of [MERIDIAN_SQUARE, QUAY_WALK])
      expect(SEED_PLACES.some((place) => place.id === id)).toBe(false);
  });

  it('takes nobody there', () => {
    for (const id of [TOWER_QUAY, MERIDIAN_SQUARE, QUAY_WALK]) {
      expect(targetFor(id), id).toBeNull();
      expect(reachable(id), id).toBe(false);
      expect(recordOf(id)?.stage, id).not.toBe('open');
    }
  });

  it('is no part of the first load', () => {
    const modules = firstLoad();
    expect(modules.size).toBeGreaterThan(40);
    const named = [...modules]
      .filter(([file, text]) =>
        /towerQuay\/|QUAY_PLAN|TOWER_QUAY_(KIT|PLOTS|ROADS|TOWERS|BLOCKS)/.test(file + text),
      )
      .map(([file]) => file);
    expect(named).toEqual([]);
  });

  it('has a slab behind every footway, so nobody will stand in the paving', () => {
    const holes = streetHoles(
      layoutRoads(TOWER_QUAY_ROADS),
      { blocks: TOWER_QUAY_BLOCKS },
      QUAY_PLAN.bounds,
    );
    expect(holes.slice(0, 5)).toEqual([]);
  });
});
