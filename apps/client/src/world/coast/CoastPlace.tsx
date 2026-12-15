/**
 * The coastal tram town (DISTRICTS, atlas item 3), the whole place: the sea
 * and its headland and islands, the hills behind, the seafront road and
 * the seawall, the line on its ballast behind timber fences, the level
 * crossing, the overhead line and the town's poles and wires, the halt, the
 * tram running to the timetable, the apartment blocks with their balconies,
 * and the planting. `docs/design/DISTRICTS-LEVEL.md` says what each part
 * matches in the founder's references.
 */

import { useMemo } from 'react';
import type { CoastTramPose, CrossingState } from '@roomate/sim';
import { COAST_TOWN_LAND, COAST_TOWN_SEA, COAST_LAYOUT } from '@roomate/content';
import { Planting } from '../landscape/Planting.tsx';
import { DistrictSea } from '../districts/DistrictSea.tsx';
import { Landforms } from '../districts/Landforms.tsx';
import { Apartments } from './Apartments.tsx';
import { Crossing } from './Crossing.tsx';
import { Ground } from './Ground.tsx';
import { Overhead } from './Overhead.tsx';
import { Platform } from './Platform.tsx';
import { Roads } from './Roads.tsx';
import { TownStreet } from './TownStreet.tsx';
import { Track } from './Track.tsx';
import { Tram } from './Tram.tsx';
import { useCoastMaterials } from './coastMaterials.ts';
import { coastPlanting } from './coastPlanting.ts';

interface CoastPlaceProps {
  readonly night: boolean;
  readonly minuteRef: { readonly current: number };
  readonly crossingRef: { readonly current: CrossingState };
  readonly posesRef?: { current: CoastTramPose[] };
}

export function CoastPlace({
  night,
  minuteRef,
  crossingRef,
  posesRef,
}: CoastPlaceProps): React.JSX.Element {
  const m = useCoastMaterials(night);
  const plants = useMemo(coastPlanting, []);
  return (
    <group>
      <DistrictSea
        shoreZ={COAST_LAYOUT.seawall.edgeZ}
        seaward={-1}
        level={COAST_TOWN_SEA.level}
        shallow={COAST_TOWN_SEA.shallow}
        deep={COAST_TOWN_SEA.deep}
      />
      <Landforms specs={COAST_TOWN_LAND} />
      <Ground />
      <Track materials={m} />
      <Roads materials={m} crossingRef={crossingRef} />
      <Crossing materials={m} crossingRef={crossingRef} night={night} />
      <Overhead materials={m} />
      <Platform materials={m} night={night} />
      <TownStreet night={night} />
      <Apartments night={night} />
      <Planting plants={plants} wind={0.3} />
      <Tram night={night} minuteRef={minuteRef} {...(posesRef === undefined ? {} : { posesRef })} />
    </group>
  );
}
