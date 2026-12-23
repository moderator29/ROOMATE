/**
 * The coastal tram town (DISTRICTS, atlas item 3), the whole place: the
 * headland and islands, the hills behind, the seafront road and
 * the seawall, the line on its ballast behind timber fences, the level
 * crossing, the overhead line and the town's poles and wires, the halt, the
 * tram running to the timetable, the apartment blocks with their balconies,
 * and the planting. The sea and the beach, with its people, are
 * `beach/GullBeach.tsx`. `docs/design/DISTRICTS-LEVEL.md` says what each part
 * matches in the founder's references.
 */

import { useMemo } from 'react';
import type { CoastTramPose, CrossingState } from '@roomate/sim';
import { COAST_TOWN_LAND, type CoastDetail } from '@roomate/content';
import { Planting } from '../landscape/Planting.tsx';
import { Landforms, type CrownDraw } from '../districts/Landforms.tsx';
import { Apartments } from './Apartments.tsx';
import { MergeLocal } from './MergeLocal.tsx';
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

/** The town's fixed parts are cut in strips this long and culled strip by strip; a strip costs no draw call (`gathered`). */
const COAST_STRIP_METRES = 45;

/** Past this far off the camera, metres, a strip's overhead wires are left off. */
const COAST_WIRES_TO_M = 110;

interface CoastPlaceProps {
  /** What this tier draws (`COAST_DETAIL`). */
  readonly detail: CoastDetail;
  readonly night: boolean;
  readonly minuteRef: { readonly current: number };
  readonly crossingRef: { readonly current: CrossingState };
  readonly posesRef?: { current: CoastTramPose[] };
}

/**
 * The hills round Gull Point: the nearest rock is 150 metres from the end of
 * the promenade, so boulders are twenty triangles, and nothing is set down
 * where the hill stands in front of it from the whole seafront.
 */
export function coastWoods(detail: CoastDetail): CrownDraw {
  return {
    share: detail.crownShare,
    detail: detail.crownDetail,
    groundStep: detail.hillStep,
    boulderDetail: 0,
    eyes: [-140, 0, 200].flatMap((x) => [-150, -20, 60].map((z) => [x, 6, z] as const)),
  };
}

export function CoastPlace({
  detail,
  night,
  minuteRef,
  crossingRef,
  posesRef,
}: CoastPlaceProps): React.JSX.Element {
  const m = useCoastMaterials(night);
  const plants = useMemo(coastPlanting, []);
  const crowns = useMemo(() => coastWoods(detail), [detail]);
  return (
    <group>
      <Landforms specs={COAST_TOWN_LAND} crowns={crowns} />
      <Ground />
      {/* The fixed town drawn one mesh per material; remade when night swaps the materials. */}
      <MergeLocal
        key={night ? 'night' : 'day'}
        cell={COAST_STRIP_METRES}
        instances
        oneShadow
        thinFrom={COAST_WIRES_TO_M}
      >
        <Track materials={m} clips={detail.railClips} />
        <Roads materials={m} crossingRef={crossingRef} />
        <Crossing materials={m} crossingRef={crossingRef} night={night} />
        <Overhead materials={m} />
        <Platform materials={m} night={night} />
        <TownStreet night={night} />
      </MergeLocal>
      <Apartments night={night} lean={detail.leanBlocks} />
      <Planting plants={plants} wind={0.3} />
      <Tram night={night} minuteRef={minuteRef} {...(posesRef === undefined ? {} : { posesRef })} />
    </group>
  );
}
