/** A stop's kerb post in shapes: its steel, its route flag and the two faces of its panel. */

import { BoxGeometry, type BufferGeometry, CylinderGeometry, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boardAspect } from './signTextures.ts';

/** Departures on a panel. */
export const KERB_BOARD_ROWS = 3;
const PANEL_WIDTH = 1.25;
const PANEL_Y = 1.95;
const POLE_HEIGHT = 3.2;

interface Stop {
  readonly x: number;
  readonly z: number;
}

const panelHeight = (): number => PANEL_WIDTH / boardAspect(KERB_BOARD_ROWS);

/** A stop's post, flag and panel as sizes, for the lens to keep clear of. */
export const KERB_POST = {
  pole: 0.05,
  poleHeight: POLE_HEIGHT,
  panel: { width: PANEL_WIDTH + 0.08, height: panelHeight() + 0.08 },
  panelY: PANEL_Y,
  flag: 0.5,
  flagY: POLE_HEIGHT - 0.22,
} as const;

function joined(parts: BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}

/** The poles and the panels' frames, all the stops' together. */
export function postsOf(stops: readonly Stop[]): BufferGeometry {
  return joined(
    stops.flatMap(({ x, z }) => [
      new CylinderGeometry(0.045, 0.05, POLE_HEIGHT, 12).translate(x, POLE_HEIGHT / 2, z),
      new BoxGeometry(PANEL_WIDTH + 0.08, panelHeight() + 0.08, 0.06)
        .rotateY(Math.PI / 2)
        .translate(x, PANEL_Y, z),
    ]),
  );
}

/** The route flags, all the stops' together. */
export function flagsOf(stops: readonly Stop[]): BufferGeometry {
  return joined(
    stops.map(({ x, z }) =>
      new PlaneGeometry(0.5, 0.5).rotateY(Math.PI / 2).translate(x, POLE_HEIGHT - 0.22, z),
    ),
  );
}

/** One panel, read from either side, turned along the pavement at reading height. */
export function panelFaces(): BufferGeometry {
  return joined(
    [1, -1].map((side) =>
      new PlaneGeometry(PANEL_WIDTH, panelHeight())
        .rotateY(side > 0 ? 0 : Math.PI)
        .translate(0, 0, 0.032 * side)
        .rotateY(Math.PI / 2)
        .translate(0, PANEL_Y, 0),
    ),
  );
}
