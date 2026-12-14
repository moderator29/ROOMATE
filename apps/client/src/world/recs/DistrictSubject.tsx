/**
 * A registry place, shot where it stands in the generated district (W-01).
 *
 * The district is drawn by its owners' own components, untouched: this file
 * only finds the building the place id names and stands the stage's camera
 * at its door.
 */

import { useMemo, useRef } from 'react';
import {
  LAMPS,
  MARKET_ROW,
  MARKET_ROW_MARKET,
  SEED_PLACES,
  getWeather,
} from '@roomate/content';
import { lampGlow } from '@roomate/sim';
import {
  arrivalPosition,
  facingRadians,
  generateDistrict,
  placeId,
  worldGraphFrom,
} from '@roomate/world';
import { DistrictView } from '../DistrictView.tsx';
import { MarketStalls } from '../MarketStalls.tsx';
import { OutdoorLight } from '../OutdoorLight.tsx';
import { SquareView } from '../SquareView.tsx';
import { lanesOfDistrict } from '../transit/lanes.ts';
import { parkedVehiclesOf } from '../transit/parked.ts';
import { Traffic } from '../transit/Traffic.tsx';
import { ReviewStage } from './ReviewStage.tsx';
import type { StageQuery, StageSubject } from './stageTypes.ts';

export function DistrictSubject({ query }: { readonly query: StageQuery }): React.JSX.Element {
  const layout = useMemo(() => generateDistrict(MARKET_ROW), []);
  const lanes = useMemo(() => lanesOfDistrict(layout), [layout]);
  const parked = useMemo(() => parkedVehiclesOf(layout), [layout]);

  const subject = useMemo<StageSubject>(() => {
    const building = layout.buildings.find((one) => one.place === query.place);
    if (building !== undefined) {
      /* The way the front looks out, not the way a raccoon faces to go in. */
      const angle = facingRadians(building.facing);
      return {
        door: {
          x: building.entrance.x,
          z: building.entrance.z,
          outX: Math.sin(angle),
          outZ: Math.cos(angle),
        },
        interior: null,
        blockers: layout.obstacles.boxes,
      };
    }
    /* Not a building (a square, a district): stand at its arrival point. */
    const graph = worldGraphFrom(SEED_PLACES);
    const id = query.place ?? MARKET_ROW_PLACE;
    const at = arrivalPosition(graph, placeId(...id.split('/')));
    return {
      door: { x: at.x, z: at.z, outX: Math.sin(at.facing), outZ: Math.cos(at.facing) },
      interior: null,
      blockers: layout.obstacles.boxes,
    };
  }, [layout, query.place]);

  const viewer = useMemo(() => ({ x: subject.door.x, z: subject.door.z }), [subject]);
  const viewerRef = useRef(viewer);
  const night = lampGlow(query.hours, getWeather('bright'), LAMPS.onHour, LAMPS.offHour);

  return (
    <ReviewStage
      query={query}
      subject={subject}
      light={<OutdoorLight hours={query.hours} weather="bright" />}
    >
      <DistrictView
        layout={layout}
        viewer={viewer}
        viewerRef={viewerRef}
        night={night}
        hour={query.hours}
      />
      <MarketStalls layout={layout} market={MARKET_ROW_MARKET} />
      <SquareView layout={layout} viewerRef={viewerRef} />
      <Traffic lanes={lanes} seed={layout.def.seed} hours={query.hours} parked={parked} />
    </ReviewStage>
  );
}

const MARKET_ROW_PLACE = 'mainland/riverside/market-row';
