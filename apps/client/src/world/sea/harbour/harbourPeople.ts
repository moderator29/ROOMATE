/**
 * Who is about the harbour: raccoons at the cafes' tables, a few at the
 * quay's edge and on the benches looking at the boats, the crew sitting in
 * the cockpits of the boats nearest the gangway and working the fishing
 * boats' decks, and people out on the pier and at its head, looking at the
 * sea. Low-tier crowd figures (`Crowd`), seeded so every device and every
 * visit has the same people in the same places.
 */

import { BOAT_SPECS, HARBOUR, kneesOver, PIER, REST } from '@roomate/content';
import { makeCitizens, type CrowdActivity, type CrowdPerson } from '@roomate/sim';
import { hash2 } from '../../districts/noise.ts';
import { sheerAt } from '../boats/hullGeometry.ts';
import type { Berth } from './harbourLayout.ts';

interface Spot {
  readonly x: number;
  readonly z: number;
  readonly floorY: number;
  readonly facing: number;
  readonly activity: CrowdActivity;
  readonly seatY?: number;
}

/** Facing the sea (-z). */
const SEA = Math.PI;

/** A point in a moored boat's own frame, in the world. */
function onBoard(b: Berth, x: number, z: number): { x: number; z: number } {
  const c = Math.cos(b.heading);
  const s = Math.sin(b.heading);
  return { x: b.x + x * c + z * s, z: b.z - x * s + z * c };
}

function spots(berths: readonly Berth[], level: number): Spot[] {
  const out: Spot[] = [];
  const top = HARBOUR.apron.topY;
  /* At the cafes' tables, facing across them. */
  HARBOUR.cafesX.forEach((x, cafe) => {
    for (let t = 0; t < 4; t += 1) {
      const tx = x - 4.5 + t * 3;
      const tz = HARBOUR.cafeZ - 5.5 - (t % 2) * 1.6;
      for (const side of [-1, 1]) {
        if (hash2(cafe * 10 + t, side) > 0.62) continue;
        out.push({
          x: tx + side * (0.7 - kneesOver(0.42)),
          z: tz,
          floorY: top,
          facing: side === 1 ? -Math.PI / 2 : Math.PI / 2,
          activity: 'sitting',
          seatY: REST.seat.cut.cushionM,
        });
      }
    }
    /* One at the counter. */
    out.push({ x: x + 1, z: HARBOUR.cafeZ - 2.8, floorY: top, facing: 0, activity: 'queuing' });
  });
  /* On the benches and at the quay's edge, looking at the boats. */
  for (
    let x = HARBOUR.apron.fromX + 17, i = 0;
    x < HARBOUR.apron.toX - 6;
    x += HARBOUR.quayLampEvery, i += 1
  ) {
    if (hash2(i, 8.8) < 0.6) {
      out.push({
        x: x - 0.4,
        z: HARBOUR.apron.quayZ + 3.2 - kneesOver(0.4),
        floorY: top,
        facing: SEA,
        activity: 'sitting',
        seatY: REST.seat.cut.cushionM,
      });
    }
    if (hash2(i, 9.9) < 0.45) {
      out.push({
        x: x + 4,
        z: HARBOUR.apron.quayZ + 1.4,
        floorY: top,
        facing: SEA + 0.3,
        activity: 'talking',
      });
      out.push({
        x: x + 4.8,
        z: HARBOUR.apron.quayZ + 1.7,
        floorY: top,
        facing: SEA - 0.9,
        activity: 'talking',
      });
    }
  }
  /* Crew in the cockpits of the sailing boats nearest the gangway, and on the fishing boats. */
  const near = [...berths]
    .filter((b) => b.kind !== 'motor')
    .sort(
      (a, b) => Math.abs(a.x - HARBOUR.pontoon.gangwayX) - Math.abs(b.x - HARBOUR.pontoon.gangwayX),
    )
    .slice(0, 7);
  near.forEach((b, i) => {
    const spec = BOAT_SPECS[b.kind];
    const deck = level + sheerAt(spec, 0.3) - 0.14;
    if (b.kind === 'fishing') {
      const p = onBoard(b, -spec.length * 0.12, (i % 2 === 0 ? 1 : -1) * 0.6);
      out.push({
        x: p.x,
        z: p.z,
        floorY: deck,
        facing: b.heading + Math.PI / 2,
        activity: 'standing',
      });
      return;
    }
    const side = i % 2 === 0 ? 1 : -1;
    const p = onBoard(b, -spec.length * 0.24, side * (spec.beam * 0.29 - kneesOver(0.42)));
    out.push({
      x: p.x,
      z: p.z,
      floorY: deck,
      facing: b.heading + (side === 1 ? Math.PI : 0),
      activity: 'sitting',
      seatY: REST.seat.cut.cushionM,
    });
  });
  /* Out on the pier, at the rails, and at its head. */
  for (let z = PIER.fromZ - 20, i = 0; z > PIER.toZ + 10; z -= 17, i += 1) {
    const side = i % 2 === 0 ? 1 : -1;
    out.push({
      x: PIER.x + side * (PIER.width / 2 - 0.55),
      z,
      floorY: PIER.deckY,
      facing: side === 1 ? Math.PI / 2 : -Math.PI / 2,
      activity: 'standing',
    });
  }
  const headZ = PIER.toZ - PIER.head.depth / 2 + 0.7;
  for (const dx of [-4.5, -2.6, 1.8, 4.2]) {
    out.push({ x: PIER.x + dx, z: headZ, floorY: PIER.deckY, facing: SEA, activity: 'standing' });
  }
  out.push({
    x: PIER.x - 0.8,
    z: PIER.toZ - 0.3,
    floorY: PIER.deckY,
    facing: SEA,
    activity: 'sitting',
    seatY: REST.seat.cut.cushionM,
  });
  out.push({
    x: PIER.x + 0.9,
    z: PIER.toZ + 0.3,
    floorY: PIER.deckY,
    facing: 0,
    activity: 'sitting',
    seatY: REST.seat.cut.cushionM,
  });
  return out;
}

export function harbourPeople(berths: readonly Berth[], level: number, share = 1): CrowdPerson[] {
  const placed = spots(berths, level).filter((_, i) => hash2(i, 71.3) < share);
  const looks = makeCitizens(
    'gull-point-harbour',
    { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    placed.length,
  );
  const out: CrowdPerson[] = [];
  placed.forEach((spot, index) => {
    const look = looks[index]?.look;
    if (look === undefined) return;
    out.push({
      id: `gull-harbour-${String(index)}`,
      index,
      tier: 'middle',
      x: spot.x,
      z: spot.z,
      facing: spot.facing,
      speed: 0,
      activity: spot.activity,
      look,
      workwear: null,
      seatY: spot.seatY ?? null,
      reason: null,
      floorY: spot.floorY,
    });
  });
  return out;
}
