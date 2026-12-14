/**
 * The buses in the traffic are the timetable's buses.
 *
 * Lane 14's Tailway network says where every bus is at a minute
 * (`tailwayVehiclesOn`); this turns that into what the traffic draws: a city
 * bus in its line's colour, facing along its route, with its brake lamps lit
 * and its doors open while it stands at a stop. Nothing here moves a bus: a
 * bus that is late on the street would be a bus that is late on the board.
 *
 * Positions are the network's own metres (the city plan in
 * `packages/content/src/rail/network.ts`). Facing uses the same angle as
 * every other vehicle: 0 is +Z.
 */

import { TAILWAY_LINES, type TailwayLine } from '@roomate/content';
import { tailwayVehiclesOn } from './network/vehicles.js';

export interface BusInTraffic {
  readonly lineId: string;
  /** Stable while the trip runs, so the client can keep a wheel's spin by it. */
  readonly key: string;
  readonly kindId: 'city-bus';
  /** The line's colour: a bus wears its route. */
  readonly colour: string;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly atStop: string | null;
  readonly doorsOpen: boolean;
  /** Standing at a stop: brake lamps on, hazards off, doors open. */
  readonly standing: boolean;
}

/** Every bus in service at an absolute sim minute, from the timetable. */
export function busesInTraffic(
  minute: number,
  lines: readonly TailwayLine[] = TAILWAY_LINES,
): readonly BusInTraffic[] {
  const out: BusInTraffic[] = [];
  for (const line of lines) {
    if (line.mode !== 'bus') continue;
    for (const bus of tailwayVehiclesOn(line, minute)) {
      out.push({
        lineId: line.id,
        key: `${line.id}:${bus.direction}:${bus.trip.starts}`,
        kindId: 'city-bus',
        colour: line.colour,
        x: bus.x,
        z: bus.z,
        facing: bus.heading,
        atStop: bus.atStop,
        doorsOpen: bus.doorsOpen,
        standing: bus.atStop !== null,
      });
    }
  }
  return out;
}
