/**
 * Everything at Riverside International outside the hall's own plan: the
 * airfield, its aircraft and the ground crews, under a real sky.
 *
 * Mounted with the terminal (in the game and in the harness). It reads the
 * sim minute from the caller each frame, lights the scene from the approved
 * HDRI sky, and opens the view: an interior's camera stops at 100 m and its
 * haze closes at 92, which would hide a runway 300 m away, so while the
 * airport is drawn the far plane goes out to the horizon and the haze pulls
 * back to the far side of the field. Both are put back on the way out.
 */

import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Fog, PerspectiveCamera } from 'three';
import { SkyLight } from '../../render/SkyLight.tsx';
import { AirportAircraft } from './aircraft/AirportAircraft.tsx';
import { GroundVehicles } from './apron/GroundVehicles.tsx';
import { JetBridges } from './apron/JetBridges.tsx';
import { HallCeiling } from './buildings/HallCeiling.tsx';
import { Landside } from './buildings/Landside.tsx';
import { Piers } from './buildings/Piers.tsx';
import { LandsideTraffic } from './landside/LandsideTraffic.tsx';
import { disposeStructureMaterials } from './buildings/structureMaterials.ts';
import { setAirfieldClock } from './airfieldClock.ts';
import { AirfieldGround } from './field/AirfieldGround.tsx';
import { disposeSurfaces } from './field/surfaces.ts';

/** How far the airport is drawn, and where its haze starts and ends. */
const VIEW = { near: 0.3, far: 6000, hazeNear: 260, hazeFar: 4200 } as const;

export interface AirportWorldProps {
  /** The fractional sim minute to draw, read each frame. */
  readonly minute: () => number;
  /** 0 by day to 1 at night: how far down the sky's own light goes. */
  readonly night: number;
}

export function AirportWorld({ minute, night }: AirportWorldProps): React.JSX.Element {
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    setAirfieldClock(minute);
  }, [minute]);

  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const before = { near: camera.near, far: camera.far };
    /* A nearer near plane would leave too little depth precision for paint on a runway a kilometre off. */
    camera.near = Math.max(camera.near, VIEW.near);
    camera.far = VIEW.far;
    camera.updateProjectionMatrix();
    return () => {
      camera.near = before.near;
      camera.far = before.far;
      camera.updateProjectionMatrix();
    };
  }, [camera]);

  useEffect(() => {
    const fog = scene.fog;
    if (!(fog instanceof Fog)) return;
    const { near, far } = fog;
    return () => {
      fog.near = near;
      fog.far = far;
    };
  }, [scene]);

  /* The scene's haze belongs to the light rig, which may set it again; it is held open each frame. */
  useFrame(() => {
    const fog = scene.fog;
    if (fog instanceof Fog) {
      fog.near = VIEW.hazeNear;
      fog.far = VIEW.hazeFar;
    }
  });

  useEffect(
    () => () => {
      disposeStructureMaterials();
      disposeSurfaces();
    },
    [],
  );

  return (
    <group name="airport-world">
      <SkyLight night={night} />
      <AirfieldGround />
      <AirportAircraft />
      <Piers />
      <JetBridges />
      <GroundVehicles />
      <Landside />
      <HallCeiling />
      <LandsideTraffic />
    </group>
  );
}
