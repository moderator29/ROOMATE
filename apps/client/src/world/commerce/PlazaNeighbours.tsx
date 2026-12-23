/**
 * The two sides of the plaza the podium leaves open, built: the houses
 * across the boulevard and across the lane, from the city's own building
 * kit, with the lane's kerbs and a row of street trees in front of them.
 * Where each stands is data (`PLAZA_NEIGHBOURS`); none of it is reached on
 * foot, so none of it is solid.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BUILDING_DESIGNS,
  GLASSWHARF_PLAZA,
  PLAZA_NEIGHBOURS,
  PLAZA_PLANTER_BEDS,
  PLAZA_STREET_TREES,
  SPECIES,
  type KitTier,
} from '@roomate/content';
import {
  chooseSpecies,
  grow,
  plantSlot,
  type BuildingPlacement,
  type Keepouts,
  type PlantRecord,
} from '@roomate/world';
import { BuildingSet } from '../building/kit/BuildingSet.tsx';
import { winterAsked } from '../winter/season.ts';
import { Planting } from '../landscape/Planting.tsx';

/** The houses a side at a time, so the side behind the camera is not drawn at all. */
const SIDES: readonly (readonly BuildingPlacement[])[] = ([2, 3, 1] as const).map((side) =>
  PLAZA_NEIGHBOURS.flatMap(({ id, design: name, x, z, facing }) => {
    const design = BUILDING_DESIGNS[name];
    return design === undefined || facing !== side ? [] : [{ id, design, x, z, facing }];
  }),
);

const HELD: ReadonlyMap<string, KitTier> = new Map(
  PLAZA_NEIGHBOURS.flatMap(({ id, backdrop }) => (backdrop === true ? [[id, 'mid']] : [])),
);

/** Nothing on the plaza is close enough to a planter for its leaves to need keeping off. */
const CLEAR: Keepouts = { roads: [], footprints: [], doors: [], openings: [] };

/** Kept low: a raised bed is as high as his chest already, and he is watched over it. */
const LOW_M = 0.45;
const kept = (plant: PlantRecord): PlantRecord => {
  const scale = Math.min(1, LOW_M / plant.height);
  return { ...plant, height: plant.height * scale, spread: plant.spread * Math.sqrt(scale) };
};

/** Street trees across both streets; in the plaza's own planters a young tree over a mixed bed. */
const PLANTS: readonly PlantRecord[] = [
  ...PLAZA_STREET_TREES.flatMap((at, i) => {
    const id = `gw-street-tree-${String(i)}`;
    const species = chooseSpecies('temperate', 'street', id, ['broadleaf']);
    return species === null ? [] : [grow(id, species, at, { container: 'pit' })];
  }),
  ...PLAZA_PLANTER_BEDS.flatMap(({ x, z, width, depth, soil }, i) => {
    const id = `gw-planter-${String(i)}`;
    const species = chooseSpecies('temperate', 'plaza', id, ['broadleaf']);
    const bed = { id, x, z, y: soil, width: width - 0.3, depth: depth - 0.3 };
    return [
      ...(species === null ? [] : [grow(id, species, { x, z }, { soil })]),
      ...plantSlot('bed', bed, 'temperate', CLEAR).plants.map(kept),
    ];
  }),
];

/** Under snow only what keeps its leaves is left in the beds; the trees stand bare by themselves. */
const WINTER_PLANTS = PLANTS.filter((plant) => {
  const { form } = SPECIES[plant.species];
  return form === 'broadleaf' || form === 'canopy' || form === 'shrub';
});

export function PlazaNeighbours({
  hour,
  night,
}: {
  readonly hour: number;
  readonly night: boolean;
}): React.JSX.Element {
  const winter = winterAsked();
  const viewerRef = useRef({ x: GLASSWHARF_PLAZA.width / 2, z: GLASSWHARF_PLAZA.depth / 2 });
  useFrame(({ camera }) => {
    viewerRef.current.x = camera.position.x;
    viewerRef.current.z = camera.position.z;
  });
  return (
    <>
      {SIDES.map((placements) => (
        <BuildingSet
          key={placements[0]?.id}
          placements={placements}
          viewerRef={viewerRef}
          night={night ? 1 : 0}
          hour={hour}
          held={HELD}
          still
        />
      ))}
      <Planting plants={winter ? WINTER_PLANTS : PLANTS} wind={0.2} winter={winter} />
    </>
  );
}
