/**
 * Daylight out of doors, on the flat's own clock.
 *
 * What the art is matching: reference 04's light is soft, even and
 * warm-neutral — a lit room rather than a dramatised one — and reference
 * 07's street daylight is bright and flat with a clean blue-grey sky. So
 * nothing here invents a palette. The sun's colour, strength, bearing and
 * elevation and the colour of the sky all come from `TIME_OF_DAY`, the same
 * five keys the flat's own rig interpolates through (`skyAt`), which is what
 * makes walking out of the front door look like the same weather seen
 * through a different window.
 *
 * Weather is palette and contrast, never a filter: it scales the hour's own
 * sun and hemisphere and pulls the sky and the fog towards one colour.
 *
 * **The city tier** (`docs/QUALITY-BAR.md`, 14 December). Given `city`, the
 * sun casts a soft shadow map fitted round the player and moved with them,
 * the fog becomes height fog that lies on the street and leaves the tower
 * tops clear, and the fills are taken down because the sky's own image
 * (`render/SkyLight.tsx`) is lighting the street as well.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, type DirectionalLight, Fog, FogExp2, type Object3D, Vector3 } from 'three';
import {
  CITY_LIGHT,
  DISTRICT_FOG,
  HEIGHT_FOG,
  OUTDOOR_FILL,
  PALETTE,
  getWeather,
  type TierSettings,
  type WeatherId,
} from '@roomate/content';
import { skyAt } from '../scene/lighting/timeOfDay.ts';

export interface CityLighting {
  readonly settings: TierSettings;
  /** The player, whom the shadow map follows. */
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

interface OutdoorLightProps {
  /** Hour of the day, 0 to 24. */
  readonly hours: number;
  readonly weather?: WeatherId;
  /** The street's own tier: shadows, height fog and image-based light. */
  readonly city?: CityLighting;
  /** How far up the night is, 0 to 1: the fill comes down with it. */
  readonly night?: number;
}

export interface OutdoorSky {
  readonly sunPosition: readonly [number, number, number];
  readonly sun: Color;
  readonly sunIntensity: number;
  readonly sky: Color;
  /** What is behind the buildings, which is not what lights them. */
  readonly behind: Color;
  readonly ground: Color;
  readonly hemisphere: number;
  readonly fogNear: number;
  readonly fogFar: number;
  /** Ambient fill. Comes up as the sun goes down: see `OUTDOOR_FILL`. */
  readonly fill: number;
}

/** The hour's light, with the weather's hand on it. Pure: tested on its own. */
export function outdoorSky(hours: number, weather: WeatherId): OutdoorSky {
  const key = skyAt(hours, [0, 0]);
  const sheet = getWeather(weather);
  const tint = new Color(sheet.tint);
  /*
   * Two different colours, as the flat's rig has them: `backdrop` is what is
   * behind the buildings, and `sky`/`ground` are what the hemisphere fill
   * puts on the tops and undersides of things. Lighting the street with the
   * backdrop washes the whole district in the colour of the horizon, which
   * at dusk turns every facade tan.
   */
  const behind = key.backdrop.clone().lerp(tint, sheet.tintStrength);
  const fill = key.sky.clone().lerp(tint, sheet.tintStrength);

  return {
    // The flat's rig aims its sun at the middle of one room; a district is
    // two hundred metres across, so the same bearing and elevation are cast
    // out far enough to read as parallel over the whole street.
    sunPosition: [key.sunPosition[0] * 9, key.sunPosition[1] * 9, key.sunPosition[2] * 9],
    sun: key.sun.clone().lerp(tint, sheet.tintStrength * 0.5),
    sunIntensity: key.sunIntensity * sheet.sunScale,
    sky: fill,
    behind,
    ground: key.ground.clone().lerp(new Color(PALETTE.floorPale), 0.35),
    hemisphere: key.hemisphere * sheet.hemisphereScale,
    fill:
      OUTDOOR_FILL.byDay +
      (OUTDOOR_FILL.byNight - OUTDOOR_FILL.byDay) *
        Math.max(0, Math.min(1, 1 - key.sunIntensity / 1.1)),
    fogNear: DISTRICT_FOG.near * sheet.fogScale,
    fogFar: DISTRICT_FOG.far * sheet.fogScale,
  };
}

export function OutdoorLight({
  hours,
  weather = 'bright',
  city,
  night = 0,
}: OutdoorLightProps): React.JSX.Element {
  const sky = useMemo(() => outdoorSky(hours, weather), [hours, weather]);
  const scene = useThree((state) => state.scene);
  const sun = useRef<DirectionalLight>(null);
  const aim = useRef<Object3D>(null);
  const toSun = useMemo(() => new Vector3(...sky.sunPosition).normalize(), [sky.sunPosition]);
  const shadows = city?.settings.shadows === true;
  const reach = city?.settings.shadowReach ?? 0;
  const sunScale = city === undefined ? 1 : CITY_LIGHT.sunScale;
  const hemisphereScale = city === undefined ? 1 : CITY_LIGHT.hemisphereScale;
  /* The fill lit lawns and walls as if by moonlit day; after dark the
     street is lit by its lamps, so the fill keeps only a share. */
  const nightFill = 1 - (1 - CITY_LIGHT.fillKeptAtNight) * night;
  const ambientScale = (city === undefined ? 1 : CITY_LIGHT.ambientScale) * nightFill;

  /* The fog, set on the scene itself: attached to this component's group,
     three.js never applied it. Height fog for the city, denser in heavy
     weather; linear fog for the harnesses that draw without the city. */
  useEffect(() => {
    const sheet = getWeather(weather);
    const fog =
      city === undefined
        ? new Fog(sky.behind.getHex(), sky.fogNear, sky.fogFar)
        : new FogExp2(sky.behind.getHex(), HEIGHT_FOG.density / sheet.fogScale);
    scene.fog = fog;
    return () => {
      if (scene.fog === fog) scene.fog = null;
    };
  }, [city, scene, sky.behind, sky.fogNear, sky.fogFar, weather]);

  /* The sky colour behind everything, set on the scene directly: as an
     attached child it was detached when the hour's colour changed and left
     the background null, so the page showed through the sky. */
  useEffect(() => {
    scene.background = sky.behind;
    return () => {
      if (scene.background === sky.behind) scene.background = null;
    };
  }, [scene, sky.behind]);

  useEffect(() => {
    const light = sun.current;
    if (light === null || aim.current === null) return;
    light.target = aim.current;
    light.shadow.radius = CITY_LIGHT.shadowRadius;
    light.shadow.bias = CITY_LIGHT.shadowBias;
    light.shadow.normalBias = CITY_LIGHT.shadowNormalBias;
  }, [shadows]);

  /*
   * The shadow camera rides with the player, snapped to whole texels so the
   * shadows do not crawl as he walks.
   */
  useFrame(() => {
    const light = sun.current;
    const target = aim.current;
    if (city === undefined || light === null || target === null) return;
    const at = city.viewerRef.current;
    const texel = (reach * 2) / city.settings.shadowMapSize;
    const x = Math.round(at.x / texel) * texel;
    const z = Math.round(at.z / texel) * texel;
    target.position.set(x, 0, z);
    target.updateMatrixWorld();
    light.position.set(x + toSun.x * 120, toSun.y * 120, z + toSun.z * 120);
  });

  return (
    <group>
      <hemisphereLight args={[sky.sky, sky.ground, sky.hemisphere * hemisphereScale * nightFill]} />
      <ambientLight intensity={sky.fill * ambientScale} color={sky.sky} />
      <object3D ref={aim} />
      <directionalLight
        ref={sun}
        position={[sky.sunPosition[0], sky.sunPosition[1], sky.sunPosition[2]]}
        intensity={sky.sunIntensity * sunScale}
        color={sky.sun}
        castShadow={shadows}
        shadow-mapSize={[city?.settings.shadowMapSize ?? 512, city?.settings.shadowMapSize ?? 512]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={1}
        shadow-camera-far={300}
      />
    </group>
  );
}
