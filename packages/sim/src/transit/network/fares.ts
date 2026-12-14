/**
 * What a Tailway journey costs: the tickets its rides need, and the day cap.
 *
 * - Metro rides within a ticket's validity share one ticket, priced by the
 *   zones the journey passes through (5 in zone 1, 7 into zone 2).
 * - A Glide ticket also covers one metro ride on the same journey.
 * - Bus rides within an hour share one ticket; the night bus costs more.
 * - The Loop, the ferries and the Express are a ticket per ride.
 * - Capped fares (metro, Glide, bus, River Ferry) stop at the day cap: the
 *   fare that crosses it is charged only up to it, and after it, nothing.
 *
 * Integers in minor units throughout. Pure.
 */

import {
  GLIDE_METRO_CONNECTIONS,
  TAILWAY_DAY_CAP_MINOR,
  TAILWAY_FARES,
  tailwayLine,
  tailwayStop,
  type TailwayClass,
  type TailwayFareId,
} from '@roomate/content';
import { tailwayCalls, type TailwayDirection } from './timetable.js';

/** The part of a ride a fare needs. A planner's ride leg is one. */
export interface TailwayRide {
  readonly lineId: string;
  readonly fromStop: string;
  readonly toStop: string;
  readonly direction: TailwayDirection;
  readonly departs: number;
  readonly arrives: number;
}

/** One ticket the journey needs. */
export interface TailwayFareItem {
  readonly fare: TailwayFareId;
  readonly name: string;
  readonly priceMinor: number;
  readonly capped: boolean;
  /** How many of the journey's rides it covers. */
  readonly rides: number;
  readonly validMinutes: number;
}

export interface TailwayFareTotal {
  readonly items: readonly TailwayFareItem[];
  /** Before the cap. */
  readonly grossMinor: number;
  /** Taken off by the day cap. */
  readonly capReliefMinor: number;
  /** What the Jar will lose. */
  readonly fareMinor: number;
  /** The part of `fareMinor` that counts towards today's cap. */
  readonly cappedMinor: number;
  /** True once this journey reaches the cap: the receipt says "Day cap reached". */
  readonly capReached: boolean;
  /** The longest validity of the tickets, in sim minutes. */
  readonly validMinutes: number;
}

export interface TailwayFareOptions {
  readonly cls?: TailwayClass;
  /** Capped fares already paid today, in minor units. */
  readonly spentTodayMinor?: number;
}

/** The zones a ride passes through, the stops between included. */
function zonesOf(ride: TailwayRide): Set<string> {
  const line = tailwayLine(ride.lineId);
  const zones = new Set<string>();
  if (line === undefined) return zones;
  const calls = tailwayCalls(line, ride.direction);
  const from = calls.findIndex((call) => call.stopId === ride.fromStop);
  const to = calls.findIndex((call, i) => i > from && call.stopId === ride.toStop);
  for (const call of calls.slice(Math.max(0, from), to < 0 ? undefined : to + 1)) {
    const zone = tailwayStop(call.stopId)?.zone;
    if (zone !== undefined) zones.add(String(zone));
  }
  return zones;
}

function item(fare: TailwayFareId, priceMinor: number, rides: number): TailwayFareItem {
  const table = TAILWAY_FARES[fare];
  return {
    fare,
    name: table.name,
    priceMinor,
    capped: table.capped,
    rides,
    validMinutes: table.validMinutes,
  };
}

/** Rides grouped so each group fits inside one ticket's validity from its first departure. */
function groupWithin(rides: readonly TailwayRide[], validMinutes: number): TailwayRide[][] {
  const groups: TailwayRide[][] = [];
  for (const ride of rides) {
    const open = groups[groups.length - 1];
    const start = open?.[0]?.departs;
    if (open !== undefined && start !== undefined && ride.departs - start <= validMinutes) {
      open.push(ride);
    } else {
      groups.push([ride]);
    }
  }
  return groups;
}

/** The tickets a journey's rides need, and what the Jar loses after the cap. */
export function tailwayFareForRides(
  rides: readonly TailwayRide[],
  options: TailwayFareOptions = {},
): TailwayFareTotal {
  const sorted = [...rides].sort((a, b) => a.departs - b.departs);
  const fareOf = (ride: TailwayRide): TailwayFareId | undefined => tailwayLine(ride.lineId)?.fare;
  const items: TailwayFareItem[] = [];

  const glides = sorted.filter((ride) => fareOf(ride) === 'glide');
  let metros = sorted.filter((ride) => fareOf(ride) === 'metro');
  for (const glide of glides) {
    const covered = metros
      .filter((ride) => Math.abs(ride.departs - glide.departs) <= TAILWAY_FARES.glide.validMinutes)
      .slice(0, GLIDE_METRO_CONNECTIONS);
    metros = metros.filter((ride) => !covered.includes(ride));
    items.push(item('glide', TAILWAY_FARES.glide.priceMinor, 1 + covered.length));
  }
  for (const group of groupWithin(metros, TAILWAY_FARES.metro.validMinutes)) {
    const zones = new Set(group.flatMap((ride) => [...zonesOf(ride)]));
    const metro = TAILWAY_FARES.metro;
    const price = zones.has('2') ? (metro.twoZoneMinor ?? metro.priceMinor) : metro.priceMinor;
    items.push(item('metro', price, group.length));
  }

  const buses = sorted.filter((ride) => fareOf(ride) === 'bus' || fareOf(ride) === 'night-bus');
  for (const group of groupWithin(buses, TAILWAY_FARES.bus.validMinutes)) {
    const night = group.some((ride) => fareOf(ride) === 'night-bus');
    const fare: TailwayFareId = night ? 'night-bus' : 'bus';
    items.push(item(fare, TAILWAY_FARES[fare].priceMinor, group.length));
  }

  for (const ride of sorted) {
    const fare = fareOf(ride);
    if (fare === 'loop' || fare === 'river-ferry' || fare === 'coast-ferry') {
      items.push(item(fare, TAILWAY_FARES[fare].priceMinor, 1));
    }
    if (fare === 'express') {
      const express = TAILWAY_FARES.express;
      const first = options.cls === 'first' ? express.firstClassMinor : undefined;
      items.push(item('express', first ?? express.priceMinor, 1));
    }
  }

  const spent = Math.max(0, Math.trunc(options.spentTodayMinor ?? 0));
  const cappedGross = items.filter((it) => it.capped).reduce((sum, it) => sum + it.priceMinor, 0);
  const uncapped = items.filter((it) => !it.capped).reduce((sum, it) => sum + it.priceMinor, 0);
  const allowance = Math.max(0, TAILWAY_DAY_CAP_MINOR - spent);
  const cappedCharged = Math.min(cappedGross, allowance);
  return {
    items,
    grossMinor: cappedGross + uncapped,
    capReliefMinor: cappedGross - cappedCharged,
    fareMinor: cappedCharged + uncapped,
    cappedMinor: cappedCharged,
    capReached: cappedGross > 0 && spent + cappedCharged >= TAILWAY_DAY_CAP_MINOR,
    validMinutes: items.reduce((most, it) => Math.max(most, it.validMinutes), 0),
  };
}
