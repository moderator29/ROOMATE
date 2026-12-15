/**
 * Everything that grows on a Leafy Modern lane: the verge trees the lane
 * already placed, every planting slot each home's lot leaves (front hedges,
 * the side hedge to the neighbour, garden trees), and the belt of mature
 * trees behind the back gardens that closes the view, as the leafy suburb
 * reference's skyline of canopies does. No bare field reaches the horizon.
 *
 * Pure and seeded, like the lane.
 */

import type { ClimateBand, SpeciesId } from '@roomate/content';
import { plantBuilding, wallsOf } from '../landscape/buildingSeam.js';
import { grow, roll } from '../landscape/rules.js';
import type { Keepouts, PlantRecord } from '../landscape/types.js';
import { laneCentre, laneEdges, type LeafyLane } from './leafyLane.js';

/** The back belt: how far past the deepest lot it starts, its rows, and its trees' spacing. */
const BELT = {
  beyond: 3,
  rows: [0, 7.5, 15],
  spacing: 8.5,
  jitter: 2.6,
  species: ['street-plane', 'field-maple', 'scots-pine', 'field-maple', 'young-birch'],
} as const satisfies {
  readonly beyond: number;
  readonly rows: readonly number[];
  readonly spacing: number;
  readonly jitter: number;
  readonly species: readonly SpeciesId[];
};

export function lanePlanting(lane: LeafyLane, band: ClimateBand): readonly PlantRecord[] {
  /* The homes' walls, without the colliders their own hedges and trunks own. */
  const street: Keepouts = {
    roads: [],
    footprints: lane.homes.flatMap((home) => wallsOf(home.building)),
    doors: lane.homes.flatMap((home) => home.building.doors.map((d) => ({ x: d.x, z: d.z }))),
    openings: [],
  };
  const gardens = lane.homes.flatMap((home) => plantBuilding(home.building, band, street).plants);

  const edges = laneEdges(lane.def);
  const deepest = Math.max(...lane.homes.map((home) => home.placement.design.lot.depth));
  const belt: PlantRecord[] = [];
  for (const side of [-1, 1] as const) {
    BELT.rows.forEach((row, r) => {
      const offset = edges.pavement + deepest + BELT.beyond + row;
      for (let x = lane.x0; x <= lane.x1; x += BELT.spacing) {
        const id = `${lane.def.id}-belt-${side < 0 ? 'n' : 's'}${r}-${Math.round(x)}`;
        const along = x + (roll(`${id}:x`) * 2 - 1) * BELT.jitter + (r % 2) * BELT.spacing * 0.5;
        const across = side * (offset + (roll(`${id}:z`) * 2 - 1) * BELT.jitter);
        const species = BELT.species[Math.floor(roll(`${id}:sp`) * BELT.species.length)];
        if (species === undefined) continue;
        const grown = grow(id, species, { x: along, z: laneCentre(lane.def, along) + across });
        /* Old trees, a storey or two over the roofs. */
        const scale = 1.25 + roll(`${id}:age`) * 0.45;
        belt.push({ ...grown, height: grown.height * scale, spread: grown.spread * scale });
      }
    });
  }
  return [...lane.trees, ...gardens, ...belt];
}
