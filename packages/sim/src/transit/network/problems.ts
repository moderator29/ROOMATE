/**
 * Everything that can be wrong with the network's data, as sentences.
 *
 * How a new station joins (for example Lane 37's seafront station, sent as
 * an adoption patch): it adds a `TailwayStop` to `TAILWAY_STOPS`, its id to
 * a line's `stops` in order, a `via(id)` point to that line's `path`, its
 * platforms, and, if its district is new, a `TAILWAY_DISTRICTS` row. The map
 * registry, the boards, fares and the planner pick it up with no other
 * change. This list must come back empty; a test holds it.
 */

import type { TailwayDistrict, TailwayLine, TailwayStop } from '@roomate/content';
import { tailwayNearestOnTrack, tailwayTrack } from './geometry.js';

/** The most a stop may sit off its line's track, in metres. */
const ON_TRACK_METRES = 2;

export function tailwayNetworkProblems(
  stops: readonly TailwayStop[],
  lines: readonly TailwayLine[],
  districts: readonly TailwayDistrict[],
): readonly string[] {
  const problems: string[] = [];
  const byId = new Map<string, TailwayStop>();
  for (const stop of stops) {
    if (byId.has(stop.id)) problems.push(`Stop ${stop.id} is declared twice.`);
    byId.set(stop.id, stop);
    const district = districts.find((d) => d.id === stop.district);
    if (district === undefined) {
      problems.push(`Stop ${stop.id} names district ${stop.district}, which does not exist.`);
    } else if (
      Math.hypot(stop.at.x - district.centre.x, stop.at.z - district.centre.z) > district.radius
    ) {
      problems.push(`Stop ${stop.id} stands outside its district ${district.id}.`);
    }
    if (!lines.some((line) => line.stops.includes(stop.id))) {
      problems.push(`Stop ${stop.id} is served by no line.`);
    }
  }
  const lineIds = new Set<string>();
  for (const line of lines) {
    if (lineIds.has(line.id)) problems.push(`Line ${line.id} is declared twice.`);
    lineIds.add(line.id);
    if (line.stops.length < 2) problems.push(`Line ${line.id} calls at fewer than two stops.`);
    for (const id of Object.keys(line.platforms)) {
      if (!line.stops.includes(id))
        problems.push(`Line ${line.id} names a platform at ${id}, where it does not call.`);
    }
    const track = tailwayTrack(line);
    for (const id of line.stops) {
      const stop = byId.get(id);
      if (stop === undefined) {
        problems.push(`Line ${line.id} calls at ${id}, which is not a stop.`);
        continue;
      }
      const near = tailwayNearestOnTrack(track.points, track.cumulative, stop.at);
      if (near.offset > ON_TRACK_METRES) {
        problems.push(
          `Line ${line.id} passes ${Math.round(near.offset)} m from ${id}; it must pass through it.`,
        );
      }
    }
  }
  return problems;
}
