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
  PLAZA_PLANTER_TREES,
  PLAZA_STREET_TREES,
} from '@roomate/content';
import { chooseSpecies, grow, type BuildingPlacement, type PlantRecord } from '@roomate/world';
import { BuildingSet } from '../building/kit/BuildingSet.tsx';
import { Planting } from '../landscape/Planting.tsx';

const PLACEMENTS: readonly BuildingPlacement[] = PLAZA_NEIGHBOURS.flatMap(
  ({ id, design: name, x, z, facing }) => {
    const design = BUILDING_DESIGNS[name];
    return design === undefined ? [] : [{ id, design, x, z, facing }];
  },
);

/** Street trees across both streets, and the young ones in the plaza's own planters. */
const TREES: readonly PlantRecord[] = [
  ...PLAZA_STREET_TREES.map((at) => ({ at, setting: 'street' as const, soil: undefined })),
  ...PLAZA_PLANTER_TREES.map(({ soil, ...at }) => ({ at, setting: 'plaza' as const, soil })),
].flatMap(({ at, setting, soil }, i) => {
  const id = `gw-${setting}-tree-${String(i)}`;
  const species = chooseSpecies('temperate', setting, id, ['broadleaf']);
  if (species === null) return [];
  return [grow(id, species, at, soil === undefined ? { container: 'pit' } : { soil })];
});

export function PlazaNeighbours({
  hour,
  night,
}: {
  readonly hour: number;
  readonly night: boolean;
}): React.JSX.Element {
  const viewerRef = useRef({ x: GLASSWHARF_PLAZA.width / 2, z: GLASSWHARF_PLAZA.depth / 2 });
  useFrame(({ camera }) => {
    viewerRef.current.x = camera.position.x;
    viewerRef.current.z = camera.position.z;
  });
  return (
    <>
      <BuildingSet
        placements={PLACEMENTS}
        viewerRef={viewerRef}
        night={night ? 1 : 0}
        hour={hour}
      />
      <Planting plants={TREES} wind={0.2} />
    </>
  );
}
