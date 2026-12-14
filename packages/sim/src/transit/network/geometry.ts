/**
 * A line's track: distances along it, where each stop is on it, and the
 * point and heading at any distance.
 *
 * The same numbers drive a train seen from a bridge, the Glide's beam and
 * piers, and a dot on Lane 15's map. Pure: a function of the line data only.
 */

import type { CityPoint, TailwayLine, TrackPoint } from '@roomate/content';
import { tailwayStop } from '@roomate/content';

export interface TailwayTrack {
  readonly lineId: string;
  /** The track points, closed back to the first for a ring. */
  readonly points: readonly TrackPoint[];
  /** Metres from the start to each point. */
  readonly cumulative: readonly number[];
  readonly length: number;
  /**
   * Distance along the track of each stop, in outbound order. A ring has one
   * more entry than it has stops: the return to the first, at `length`.
   */
  readonly stopDistances: readonly number[];
}

export interface TrackPose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians, the angle the simulation uses: 0 faces +z, PI/2 faces +x. */
  readonly heading: number;
}

function planar(a: CityPoint, b: CityPoint): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/** The distance along a polyline nearest to a point, and how far off it the point is. */
export function tailwayNearestOnTrack(
  points: readonly TrackPoint[],
  cumulative: readonly number[],
  at: CityPoint,
): { readonly distance: number; readonly offset: number } {
  let best = { distance: 0, offset: Number.POSITIVE_INFINITY };
  for (let i = 0; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const start = cumulative[i];
    if (a === undefined || b === undefined || start === undefined) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const span = dx * dx + dz * dz;
    const t =
      span === 0 ? 0 : Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / span));
    const offset = Math.hypot(a.x + dx * t - at.x, a.z + dz * t - at.z);
    if (offset < best.offset) best = { distance: start + Math.sqrt(span) * t, offset };
  }
  return best;
}

function buildTrack(line: TailwayLine): TailwayTrack {
  const first = line.path[0];
  const points = line.ring && first !== undefined ? [...line.path, first] : [...line.path];
  const cumulative: number[] = [];
  let run = 0;
  points.forEach((point, index) => {
    const previous = points[index - 1];
    if (previous !== undefined) run += planar(previous, point);
    cumulative.push(run);
  });
  /*
   * Each stop is found on the track after the one before it, so a ring that
   * passes near its first stop again does not confuse the two.
   */
  const stopDistances: number[] = [];
  let from = 0;
  for (const stopId of line.stops) {
    const stop = tailwayStop(stopId);
    if (stop === undefined) {
      stopDistances.push(from);
      continue;
    }
    const tail = points.findIndex((_, i) => (cumulative[i] ?? 0) >= from);
    const startIndex = Math.max(0, tail - 1);
    const found = tailwayNearestOnTrack(
      points.slice(startIndex),
      cumulative.slice(startIndex),
      stop.at,
    );
    const distance = Math.max(from, found.distance);
    stopDistances.push(distance);
    from = distance;
  }
  if (line.ring) stopDistances.push(run);
  return { lineId: line.id, points, cumulative, length: run, stopDistances };
}

const TRACKS = new Map<string, TailwayTrack>();

/** The track of a line, built once and kept: it is a pure function of the data. */
export function tailwayTrack(line: TailwayLine): TailwayTrack {
  const known = TRACKS.get(line.id);
  if (known !== undefined) return known;
  const built = buildTrack(line);
  TRACKS.set(line.id, built);
  return built;
}

/** The point and heading at a distance along the track (outbound sense). */
export function tailwayPoseAlong(
  track: TailwayTrack,
  distance: number,
  reversed = false,
): TrackPose {
  const { points, cumulative } = track;
  const d = Math.max(0, Math.min(track.length, distance));
  let index = 0;
  while (index + 2 < points.length && (cumulative[index + 1] ?? 0) < d) index += 1;
  const a = points[index];
  const b = points[index + 1] ?? a;
  if (a === undefined || b === undefined) return { x: 0, y: 0, z: 0, heading: 0 };
  const start = cumulative[index] ?? 0;
  const span = (cumulative[index + 1] ?? start) - start;
  const t = span <= 0 ? 0 : (d - start) / span;
  const ay = a.y ?? 0;
  const by = b.y ?? 0;
  const forward = Math.atan2(b.x - a.x, b.z - a.z);
  return {
    x: a.x + (b.x - a.x) * t,
    y: ay + (by - ay) * t,
    z: a.z + (b.z - a.z) * t,
    heading: reversed ? forward + Math.PI : forward,
  };
}
