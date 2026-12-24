/**
 * The terminal's shell, on Lane 10's building kit: the glazed landside hall
 * the check-in, security and gates stand in, under one vaulted metal roof.
 *
 * Matches `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-terminal-monorail-viaduct.jpg`
 * at the terminal's own size: the hall covers the floor between the landside
 * kerb (z 34) and the airside glass (z 14), so the
 * apron outside the glass stays open air with the aircraft on it. The kit
 * draws the shell only; the floor, walls that collide and everything inside
 * are the terminal's own plan (`terminal.ts`).
 *
 * The front ground row is laid out so its two doors land on the plan's own
 * doorways: the departures doors at x 7 and the rail link's at x 12.
 */

import { bays, type BayDef, type BuildingDesign } from '../building/kit.js';

const pane = (width: number): BayDef => ({ module: 'curtain', width });

/**
 * The hall runs 6 m past the plan's east wall: the follow camera sits about
 * five metres east of the raccoon, so at the gate desk it would otherwise be
 * outside the glass, looking in through the mullions.
 */
const SHELL_WIDTH = 50;

/** World corner the hall's lot is measured from. */
export const AIRPORT_SHELL_AT = { x: 22, z: 34 } as const;

export const AIRPORT_SHELL: BuildingDesign = {
  id: 'airport-hall-shell',
  kind: 'civic',
  label: 'Riverside International, the hall',
  volumes: [
    {
      id: 'hall',
      x: -22,
      z: -20,
      width: SHELL_WIDTH,
      depth: 20,
      base: 0,
      storeys: ['lobby'],
      finish: 'metal-pale',
      faces: {
        front: {
          typical: [
            pane(2.75),
            pane(2.75),
            { module: 'door', width: 3, opens: 'departures', canopy: true, walkThrough: true },
            pane(2.3),
            { module: 'door', width: 2.4, opens: 'rail-link', walkThrough: true },
            ...bays(14, pane((SHELL_WIDTH - 13.2) / 14)),
          ],
        },
        back: { typical: bays(20, pane(SHELL_WIDTH / 20)) },
        left: { typical: bays(8, pane(2.5)) },
        right: { typical: bays(8, pane(2.5)) },
      },
      roof: {
        type: 'vault',
        parapet: 0,
        coping: 'metal-black',
        vault: { rise: 6, eaves: 2.5, canopy: 6, glazed: 0.18 },
      },
      slabEdge: 'metal-graphite',
    },
  ],
  lot: {
    width: 2 * (SHELL_WIDTH - 22),
    depth: 20,
    /* Floor for the strip of hall east of the plan, where the camera stands at the gate. */
    patches: [{ surface: 'paving', x: 22, z: -20, width: SHELL_WIDTH - 44, depth: 20 }],
    hedges: [],
    walls: [],
    trees: [],
    lights: [],
  },
};
