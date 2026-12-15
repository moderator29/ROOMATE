/**
 * "No lifts in some characters house while there is" (founder, 15 December).
 *
 * Two guards on getting up and down a home:
 *
 * 1. The building kit. Every home design of more than one floor has a stair
 *    from the ground to its top floor. Every apartment block over three
 *    storeys has a lift that stops at every floor of flats. A house has no
 *    lift unless the design calls for one, and only the Boss's does.
 * 2. The playable homes. Every building whose floors are interiors (Number
 *    14, Number 4, Tern House) joins every floor to the next by a stair that
 *    goes both ways, and one over three storeys has a lift to every floor.
 */

import { describe, expect, it } from 'vitest';
import { BUILDING_DESIGNS } from '../building/designs/index.js';
import { INTERIORS, PORTALS } from '../building/index.js';
import { STOREY_HEIGHT, type BuildingDesign, type BuildingKind } from '../building/kit.js';
import type { PortalKind } from '../building/types.js';
import { SEED_PLACES } from '../city/places.js';

/** Kinds that are lived in, when they have flats in them. */
const HOME_KINDS: ReadonlySet<BuildingKind> = new Set([
  'duplex',
  'family',
  'villa',
  'block',
  'tower',
]);
const HOUSE_KINDS: ReadonlySet<BuildingKind> = new Set(['duplex', 'family', 'villa']);
/** The houses whose design calls for a lift. */
const HOUSES_WITH_LIFTS: ReadonlySet<string> = new Set(['boss-duplex']);

/** The height of every floor in a design, metres above the pavement, lowest first. */
function floorLevels(design: BuildingDesign): number[] {
  const levels = new Set<number>();
  for (const volume of design.volumes) {
    let y = volume.base;
    for (const use of volume.storeys) {
      levels.add(Math.round(y * 100) / 100);
      y += STOREY_HEIGHT[use];
    }
  }
  return [...levels].sort((a, b) => a - b);
}

/** The floor heights a stair stack climbs: its volumes from `through` up, their storeys. */
function stairHeights(design: BuildingDesign, volumeIds: readonly string[]): number[] {
  const out: number[] = [];
  for (const id of volumeIds) {
    const volume = design.volumes.find((v) => v.id === id);
    if (volume === undefined) continue;
    let y = volume.base;
    for (const use of volume.storeys) {
      out.push(Math.round(y * 100) / 100);
      y += STOREY_HEIGHT[use];
    }
  }
  return out;
}

function isHome(design: BuildingDesign): boolean {
  return (
    HOME_KINDS.has(design.kind) &&
    design.volumes.some((volume) => volume.storeys.includes('residential'))
  );
}

const HOMES = Object.values(BUILDING_DESIGNS).filter(isHome);

describe('the building kit: a way up in every home', () => {
  it('finds the homes to check', () => {
    expect(HOMES.map((design) => design.id)).toEqual(
      expect.arrayContaining(['duplex-stack', 'boss-duplex', 'villa-timber', 'apartment-tower']),
    );
  });

  it('gives every home of more than one floor a stair to its top floor', () => {
    for (const design of HOMES) {
      const levels = floorLevels(design);
      if (levels.length < 2) continue;
      const reached = new Set(
        (design.vertical?.stairs ?? []).flatMap((stair) =>
          stairHeights(design, [...(stair.through ?? []), stair.volume]),
        ),
      );
      for (const level of levels) {
        expect(reached.has(level), `${design.id}: no stair reaches the floor at ${level} m`).toBe(
          true,
        );
      }
    }
  });

  it('gives every apartment block over three storeys a lift to every floor of flats', () => {
    for (const design of HOMES) {
      if (HOUSE_KINDS.has(design.kind)) continue;
      const levels = floorLevels(design);
      if (levels.length <= 3) continue;
      const served = new Set(
        (design.vertical?.lifts ?? []).flatMap((bank) =>
          stairHeights(design, [...(bank.through ?? []), bank.volume]),
        ),
      );
      const flats = design.volumes.flatMap((volume) => {
        let y = volume.base;
        return volume.storeys.flatMap((use) => {
          const at = Math.round(y * 100) / 100;
          y += STOREY_HEIGHT[use];
          return use === 'residential' ? [at] : [];
        });
      });
      for (const level of flats) {
        expect(served.has(level), `${design.id}: no lift stops at the flats at ${level} m`).toBe(
          true,
        );
      }
    }
  });

  it('puts a lift in a house only where the design calls for one', () => {
    for (const design of HOMES) {
      if (!HOUSE_KINDS.has(design.kind)) continue;
      const lifts = design.vertical?.lifts ?? [];
      if (HOUSES_WITH_LIFTS.has(design.id)) expect(lifts.length, design.id).toBeGreaterThan(0);
      else expect(lifts, design.id).toHaveLength(0);
    }
  });
});

/** `…/f3` is the third floor of `…`. A building's own place, with an interior, is its ground. */
function floorOf(place: string): { building: string; storey: number } {
  const match = /^(.*)\/f(\d+)$/.exec(place);
  if (match === null) return { building: place, storey: 0 };
  return { building: match[1] ?? place, storey: Number(match[2]) };
}

/** The floors of each building whose floors are interiors, keyed by building. */
function buildings(): Map<string, Map<number, string>> {
  const out = new Map<string, Map<number, string>>();
  for (const place of Object.keys(INTERIORS)) {
    const { building, storey } = floorOf(place);
    const floors = out.get(building) ?? new Map<number, string>();
    floors.set(storey, place);
    out.set(building, floors);
  }
  /*
   * A floor's own interior that is not under another building (a flat, a
   * shop) stands alone; and only buildings people live in are this test's
   * (a hotel's floors are the venue's own).
   */
  const homes = SEED_PLACES.filter((place) => place.venue?.kind === 'home').map((p) => p.id);
  for (const [building, floors] of out) {
    const lived = homes.some((home) => home === building || home.startsWith(`${building}/`));
    if (floors.size < 2 || !lived) out.delete(building);
  }
  return out;
}

/** Every floor reachable from the first by portals of this kind, followed both ways only if both exist. */
function reachable(floors: readonly string[], kind: PortalKind): Set<string> {
  const start = floors[0];
  if (start === undefined) return new Set();
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length > 0) {
    const at = queue.shift();
    for (const portal of PORTALS) {
      if (portal.kind !== kind || portal.from !== at || portal.to === null) continue;
      const back = PORTALS.some(
        (other) => other.kind === kind && other.from === portal.to && other.to === at,
      );
      if (back && !seen.has(portal.to)) {
        seen.add(portal.to);
        queue.push(portal.to);
      }
    }
  }
  return seen;
}

describe('the playable homes: a way up and a way down on every floor', () => {
  const multi = buildings();

  it('knows the buildings of more than one floor', () => {
    expect(multi.size).toBeGreaterThanOrEqual(3);
  });

  it('joins every floor of every building by a stair that goes both ways', () => {
    for (const [building, floors] of multi) {
      const ordered = [...floors.entries()].sort((a, b) => a[0] - b[0]).map(([, place]) => place);
      const reached = reachable(ordered, 'stair');
      for (const place of ordered) {
        expect(reached.has(place), `${building}: no stair to ${place}`).toBe(true);
      }
    }
  });

  it('gives a building over three storeys a lift to every floor', () => {
    for (const [building, floors] of multi) {
      if (Math.max(...floors.keys()) <= 3) continue;
      const ordered = [...floors.entries()].sort((a, b) => a[0] - b[0]).map(([, place]) => place);
      const reached = reachable(ordered, 'lift');
      for (const place of ordered) {
        expect(reached.has(place), `${building}: no lift to ${place}`).toBe(true);
      }
    }
  });
});
