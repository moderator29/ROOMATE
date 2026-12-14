/**
 * A few people at a stop, and the rest spread along the frontage.
 *
 * Every routine picks its stops on its own, so a popular stall at lunch had
 * a dozen people stood round it in a ring a metre wide. A stall serves a
 * few at a time: the first to arrive keep it (`CROWD.stationCap.perKind`),
 * and everybody else who came for it stands along the pavement either
 * side, a pitch apart, looking in at the frontage — browsing while they
 * wait, rather than standing on top of the people being served. Whoever
 * leaves gives their place to the next, and `easeSpread` walks them up to
 * it rather than jumping.
 *
 * Deterministic: the order is arrival and then index, never dice.
 */

import { CROWD } from '@roomate/content';
import type { Point } from '../navigate.js';
import { distanceBetween, poseAlong, type CrowdGround } from './ground.js';

/** One person standing at the end of a leg, as the cap sees them. */
export interface StandingAtStop {
  readonly stationId: string;
  readonly arriveMinute: number;
  readonly index: number;
}

/** Where an overflowing person stands instead, and which way they look. */
export interface Overflow {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/** Metres along a ring to one of its points. */
function metresTo(points: readonly Point[], at: number): number {
  let total = 0;
  for (let i = 1; i <= at && i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    if (from !== undefined && to !== undefined) total += distanceBetween(from, to);
  }
  return total;
}

/**
 * For each person over their stop's cap, where they stand instead. People
 * within the cap are not in the map and keep the place their routine gave.
 */
export function capStations(
  ground: CrowdGround,
  standing: readonly StandingAtStop[],
): Map<number, Overflow> {
  const byStation = new Map<string, StandingAtStop[]>();
  for (const one of standing) {
    const list = byStation.get(one.stationId);
    if (list === undefined) byStation.set(one.stationId, [one]);
    else list.push(one);
  }
  const moved = new Map<number, Overflow>();
  const { perKind, pitchMetres, reachMetres } = CROWD.stationCap;
  for (const [stationId, list] of byStation) {
    const station = ground.stations.find((one) => one.id === stationId);
    if (station === undefined) continue;
    const cap = perKind[station.kind];
    if (list.length <= cap) continue;
    const way = ground.ways[station.way];
    if (way === undefined || way.points.length < 2) continue;
    list.sort((a, b) => a.arriveMinute - b.arriveMinute || a.index - b.index);
    const home = metresTo(way.points, station.at);
    list.slice(cap).forEach((one, slot) => {
      /* Alternate sides, a pitch further out each pair, never past the reach. */
      const step = Math.min(reachMetres, pitchMetres * (Math.floor(slot / 2) + 1));
      const along = home + (slot % 2 === 0 ? step : -step);
      const pose = poseAlong(way.points, along);
      moved.set(one.index, { x: pose.x, z: pose.z, facing: station.facing });
    });
  }
  return moved;
}
