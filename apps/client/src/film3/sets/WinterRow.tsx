/**
 * The Row under snow, outside Number 14, as the film needs it: the same
 * pieces the game's street is built from (`world/StreetScene.tsx`), with
 * its winter look, its crowd and its signs, but no player, no camera rig
 * and no controls. The film's lens and cast are the children. The home city
 * is filmed in sleet (`SLEET`): rain and snow falling together, the street
 * soaked, umbrellas up.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { GRAPHICS_TIERS, MARKET_ROW_MARKET, SLEET } from '@roomate/content';
import {
  MARKET_ROW_CITY_BOXES,
  MARKET_ROW_KIT_LAYOUT,
  MARKET_ROW_LAYOUT,
  MARKET_ROW_PLANTING,
  MARKET_ROW_SIGNS,
  MARKET_ROW_BANNERS,
  MARKET_ROW_TOWER_SIGNS,
  MARKET_ROW_FACADE_SIGNS,
} from '../../world/marketRow.ts';
import { RenderFoundation } from '../../render/foundation/RenderFoundation.tsx';
import { NightLights } from '../../render/NightLights.tsx';
import { CityTowers } from '../../world/city/CityTowers.tsx';
import { TowerShadows } from '../../world/city/TowerShadows.tsx';
import { CitySigns } from '../../world/city/CitySigns.tsx';
import { FacadeSigns } from '../../world/city/FacadeSigns.tsx';
import { StreetBanners } from '../../world/city/StreetBanners.tsx';
import { CityPost } from '../../world/city/CityPost.tsx';
import { RowPaving } from '../../world/city/RowPaving.tsx';
import { HeroCorner } from '../../world/heroCorner/HeroCorner.tsx';
import { DistrictView } from '../../world/DistrictView.tsx';
import { Planting } from '../../world/landscape/Planting.tsx';
import { CityLife } from '../../world/life/CityLife.tsx';
import { Winter } from '../../world/winter/Winter.tsx';
import { installHeightFog } from '../../render/heightFog.ts';

installHeightFog();

const SETTINGS = GRAPHICS_TIERS.high;

interface WinterRowProps {
  /** The hour the street is lit for. */
  readonly hour: number;
  /** Where the crowd and the near detail are measured from. */
  readonly viewer: { readonly x: number; readonly z: number };
  readonly children?: React.ReactNode;
}

export function WinterRow({ hour, viewer, children }: WinterRowProps): React.JSX.Element {
  const [sky, setSky] = useState({ hour, night: hour < 7 || hour > 17 ? 0.7 : 0 });
  const viewerRef = useRef(viewer);
  const focusRef = useRef<[number, number, number]>([viewer.x, 0.6, viewer.z]);
  const tier = useMemo(() => 'high' as const, []);
  /* The light's shadow follows the viewer, so a moving car is lit wherever it drives. */
  useFrame(() => {
    focusRef.current[0] = viewer.x;
    focusRef.current[2] = viewer.z;
  });
  return (
    <>
      <RenderFoundation district="downtown" hour={sky.hour} focusRef={focusRef} />
      <NightLights layout={MARKET_ROW_LAYOUT} tier={tier} night={sky.night} viewerRef={viewerRef} />
      <RowPaving />
      <Winter sleet />
      <CityTowers boxes={MARKET_ROW_CITY_BOXES} night={sky.night} shadows hour={sky.hour} />
      <TowerShadows boxes={MARKET_ROW_CITY_BOXES} hour={sky.hour} focusRef={focusRef} />
      <CitySigns signs={MARKET_ROW_SIGNS} night={sky.night} />
      <StreetBanners plan={MARKET_ROW_BANNERS} night={sky.night} />
      <StreetBanners plan={MARKET_ROW_TOWER_SIGNS} night={sky.night} />
      <FacadeSigns signs={MARKET_ROW_FACADE_SIGNS} night={sky.night} />
      <HeroCorner layout={MARKET_ROW_LAYOUT} winter night={sky.night} />
      <DistrictView
        layout={MARKET_ROW_KIT_LAYOUT}
        viewer={viewer}
        viewerRef={viewerRef}
        night={sky.night}
        hour={sky.hour}
        wetness={SLEET.wet}
      />
      <Planting plants={MARKET_ROW_PLANTING.plants} weather="overcast" />
      <CityLife
        layout={MARKET_ROW_LAYOUT}
        market={MARKET_ROW_MARKET}
        viewerRef={viewerRef}
        hours={hour}
        day={3}
        weather="sleet"
        onSky={setSky}
      />
      <CityPost settings={SETTINGS} hour={sky.hour} night={sky.night} winter />
      {children}
    </>
  );
}
