/**
 * Gull Point's beach, whole: the sea (two scrolling ripple layers at
 * different scales, foam bands and a lip on the swash, turquoise over the
 * sand going to deep blue: `../../sea/Ocean.tsx`), the sand with its wet
 * band, the steps down from the promenade, the hired umbrellas and
 * loungers, towels, the bar, the lifeguard's tower, the people on the sand
 * and in the water, the small things on the sand (`BeachDetails.tsx`),
 * and the staff working the front.
 */

import { useMemo, useRef } from 'react';
import { COAST_BEACH, COAST_CROWD_LITE, type CoastDetail } from '@roomate/content';
import type { CoastTramPose, CrowdPerson } from '@roomate/sim';
import { Beach } from '../../sea/Beach.tsx';
import { Ocean } from '../../sea/Ocean.tsx';
import { Crowd } from '../../life/Crowd.tsx';
import { MergeLocal } from '../MergeLocal.tsx';
import { BeachBar } from './BeachBar.tsx';
import { BeachDetails } from './BeachDetails.tsx';
import { BeachFurniture } from './BeachFurniture.tsx';
import { BeachStaff } from './BeachStaff.tsx';
import { BeachSteps } from './BeachSteps.tsx';
import { LifeguardTower } from './LifeguardTower.tsx';
import { BEACH_SHORE, BEACH_STRIP_METRES, SEA_LEVEL, beachLayout } from './beachLayout.ts';
import { beachPeople } from './beachPeople.ts';

interface GullBeachProps {
  /** What this tier draws (`COAST_DETAIL`). */
  readonly detail: CoastDetail;
  readonly hours: number;
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  readonly rolesRef: { readonly current: ReadonlyMap<string, string> };
  readonly posesRef: { readonly current: readonly CoastTramPose[] };
}

export function GullBeach({
  detail,
  hours,
  viewerRef,
  rolesRef,
  posesRef,
}: GullBeachProps): React.JSX.Element {
  const layout = useMemo(() => beachLayout(detail.rentalShare), [detail.rentalShare]);
  const people = useMemo(
    () => beachPeople(layout, detail.peopleShare),
    [layout, detail.peopleShare],
  );
  const peopleRef = useRef<readonly CrowdPerson[]>(people);
  peopleRef.current = people;
  return (
    <group name="coast-beach">
      <Ocean hours={hours} shore={BEACH_SHORE} level={SEA_LEVEL} tier={detail.sea} />
      <Beach
        hours={hours}
        shore={BEACH_SHORE}
        level={SEA_LEVEL}
        length={COAST_BEACH.length}
        landward={COAST_BEACH.landward}
        coarse={detail.coarseSand}
      />
      {/* Laid out once and never moved: one mesh per look per strip of beach. */}
      <MergeLocal instances cell={BEACH_STRIP_METRES} oneShadow>
        <BeachSteps />
        <BeachBar />
        <LifeguardTower />
        <BeachFurniture layout={layout} />
      </MergeLocal>
      <BeachDetails layout={layout} smallThings={detail.smallThings} />
      <Crowd
        peopleRef={peopleRef}
        capacity={people.length}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
        lite={COAST_CROWD_LITE}
      />
      <BeachStaff posesRef={posesRef} />
    </group>
  );
}
