/**
 * A metro train's own words, placed with the sign kit in the car's frame
 * (x along the car from its middle, z across it, y up from the floor): the
 * network's name and the line on both sides of every car with the car's
 * number in a line-coloured badge, and an amber dot-matrix board over every
 * doorway inside with the next stop and, on the platform side, that the
 * doors open there. Fictional network, our own lettering; no real operator.
 */

import { RIVERSIDE_CENTRAL } from '../rail/station.js';
import { RAIL_CAR_DOOR_X } from '../rail/film.js';
import { TAILWAY_LINES, tailwayLine, tailwayStop } from '../rail/network.js';
import type { PlacedSign } from './kit.js';

const T = RIVERSIDE_CENTRAL.train;
const HALF_W = T.carWidth / 2;
/** The network's name, on every car. */
export const NETWORK_NAME = 'Tailway';

/** A car's fleet number: line, direction of the set, car. Four digits, as painted. */
export function carNumber(lineId: string, direction: 0 | 1, car: number): string {
  const line =
    Math.max(
      0,
      TAILWAY_LINES.findIndex((l) => l.id === lineId),
    ) + 1;
  return `${line}${direction + 1}0${car + 1}`;
}

/** The next stop after `stopId` running in `direction`, or null at the end of the line. */
export function nextStopFrom(lineId: string, direction: 0 | 1, stopId: string): string | null {
  const line = tailwayLine(lineId);
  if (line === undefined) return null;
  const at = line.stops.indexOf(stopId);
  if (at < 0) return null;
  const id = direction === 0 ? line.stops[at + 1] : line.stops[at - 1];
  return id === undefined ? null : (tailwayStop(id)?.name ?? null);
}

/**
 * Every car's lettering and boards, given where each car's middle is in the
 * train's frame and which side the platform is (-1 toward -z).
 */
export function trainSigns(
  lineId: string,
  direction: 0 | 1,
  centres: readonly number[],
  platformSide: 1 | -1,
  nextStop: string | null,
): PlacedSign[] {
  const line = tailwayLine(lineId);
  const colour = line?.colour ?? '#5f8a4c';
  const lineName = line?.name ?? '';
  const out: PlacedSign[] = [];
  centres.forEach((cx, car) => {
    for (const side of [-1, 1] as const) {
      out.push({
        kind: 'wall',
        bare: true,
        at: [cx + side * -3.1, 0.3, side * (HALF_W + 0.025)],
        turn: side > 0 ? 0 : Math.PI,
        size: [2.3, 0.26],
        face: {
          tone: 'livery',
          badge: carNumber(lineId, direction, car),
          badgeColour: colour,
          label: `${NETWORK_NAME} · ${lineName}`,
        },
      });
      for (const dx of RAIL_CAR_DOOR_X) {
        out.push({
          kind: 'wall',
          bare: true,
          at: [cx + dx, 2.13, side * (HALF_W - 0.24)],
          turn: side > 0 ? Math.PI : 0,
          size: [1.0, 0.17],
          face: {
            tone: 'led',
            label: nextStop === null ? 'This train ends here' : `Next: ${nextStop}`,
            sub: side === platformSide ? 'Doors open this side' : lineName,
          },
        });
      }
    }
  });
  return out;
}
