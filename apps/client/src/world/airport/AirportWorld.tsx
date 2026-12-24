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

import { use, useContext, useEffect, type ComponentType } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Fog, PerspectiveCamera } from 'three';
import { AfterDoor, CameLate } from '../../perf/AfterDoor.tsx';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import { FarGround } from '../../render/foundation/FarGround.tsx';
import { RenderFoundation } from '../../render/foundation/RenderFoundation.tsx';
import { AirportAircraft } from './aircraft/AirportAircraft.tsx';
import { AirportBrand } from './brand/AirportBrand.tsx';
import { GroundVehicles } from './apron/GroundVehicles.tsx';
import { JetBridges } from './apron/JetBridges.tsx';
import { HallCeiling } from './buildings/HallCeiling.tsx';
import { HallDressing } from './buildings/HallDressing.tsx';
import { HallFittings } from './buildings/HallFittings.tsx';
import { Landside } from './buildings/Landside.tsx';
import { Piers } from './buildings/Piers.tsx';
import { KerbDownlights } from './landside/KerbLife.tsx';
import { LandsideTraffic } from './landside/LandsideTraffic.tsx';
import { NightFront } from './landside/NightFront.tsx';
import { disposeStructureMaterials } from './buildings/structureMaterials.ts';
import { Outside } from './Outside.tsx';
import type { OutsideOf } from './showsOutside.ts';
import { setAirfieldClock } from './airfieldClock.ts';
import { AirfieldGrass, AirfieldGround } from './field/AirfieldGround.tsx';
import { FieldDressing, Hills, LandsideDressing } from './field/FieldDressing.tsx';
import { disposeSurfaces, fieldSurfaces } from './field/surfaces.ts';
import { lightHour } from '../winter/light.ts';

/** How far the airport is drawn, and where its haze starts and ends. */
const VIEW = { near: 0.3, far: 6000, hazeNear: 260, hazeFar: 4200 } as const;

export interface AirportWorldProps {
  /** The fractional sim minute to draw, read each frame. */
  readonly minute: () => number;
  /** The clock, hours since midnight; the light runs by its own (`lightHour`). */
  readonly hour: number;
}

/** The middle of the terminal: what the foundation's light is centred on. */
const CENTRE = { current: [22, 0, 24] as const };

/**
 * The foundation's sky light for the airport district (its street-level
 * backdrop would stand a city street on the horizon at the wrong scale). The
 * scene keeps its own sun (the light rig) and its own haze, held open
 * below, because the airfield runs kilometres past a room's haze.
 */
const FOUNDATION_PARTS = { sky: true, backdrop: false, fog: false, sun: false } as const;

/** Faded in, if the door did not wait for it and he would see it come. */
function Eased({
  name,
  children,
}: {
  readonly name: string;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <ModelBoundary name={name} fade="once open" late={useContext(CameLate)}>
      {children}
    </ModelBoundary>
  );
}

/** The airfield's own ground, once its pictures are in. */
function Field(): React.JSX.Element {
  use(fieldSurfaces());
  return (
    <>
      <AirfieldGround />
      <FieldDressing />
    </>
  );
}

interface FarProps {
  readonly hour: number;
  readonly minute: () => number;
}

/** What lies under everything and round it, whichever way he looks out. */
function Land(): React.JSX.Element {
  use(fieldSurfaces());
  return (
    <>
      <AirfieldGrass />
      <Hills />
    </>
  );
}

function Forecourt({ hour, minute }: FarProps): React.JSX.Element {
  use(fieldSurfaces());
  const light = lightHour(hour);
  return (
    <>
      <Landside />
      <LandsideDressing />
      <LandsideTraffic hour={hour} />
      <KerbDownlights night={light < 7 || light >= 17.5} />
      <NightFront hour={light} minute={minute} />
    </>
  );
}

function Stands(): React.JSX.Element {
  use(fieldSurfaces());
  return (
    <>
      <Piers />
      <JetBridges />
    </>
  );
}

/**
 * What is outside the hall. He comes in with his back to the forecourt and
 * the length of the hall between him and the field, so the door does not
 * wait for any of it: it comes in behind the glass once he is there.
 */
const FAR = [
  { name: 'airport: land', side: null, Part: Land },
  { name: 'airport: forecourt', side: 'front', Part: Forecourt },
  { name: 'airport: field', side: 'field', Part: Field },
  { name: 'airport: stands', side: 'field', Part: Stands },
  { name: 'airport: aircraft', side: 'field', Part: AirportAircraft },
  { name: 'airport: ground crews', side: 'field', Part: GroundVehicles },
] as const satisfies readonly {
  readonly name: string;
  /** The side of the glass it is seen through, or null for either. */
  readonly side: OutsideOf | null;
  readonly Part: ComponentType<FarProps>;
}[];

export function AirportWorld({ minute, hour }: AirportWorldProps): React.JSX.Element {
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);
  const light = lightHour(hour);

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
      <RenderFoundation
        district="airport"
        hour={light}
        focusRef={CENTRE}
        parts={FOUNDATION_PARTS}
      />
      <FarGround level={-0.6} />
      <HallCeiling />
      <HallFittings />
      <HallDressing />
      <AirportBrand hour={light} />
      {FAR.map(({ name, side, Part }, turn) => (
        <AfterDoor key={name} turn={turn}>
          <Eased name={name}>
            {side === null ? (
              <Part hour={hour} minute={minute} />
            ) : (
              <Outside side={side}>
                <Part hour={hour} minute={minute} />
              </Outside>
            )}
          </Eased>
        </AfterDoor>
      ))}
    </group>
  );
}
