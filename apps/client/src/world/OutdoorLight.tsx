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
 * sun and hemisphere and pulls the sky and the fog towards one colour. There
 * is no post-processing pass, no particle, and no new dependency.
 */

import { useMemo } from 'react';
import { Color } from 'three';
import { OUTDOOR_FILL, PALETTE, getWeather, type WeatherId } from '@roomate/content';
import { skyAt } from '../scene/lighting/timeOfDay.ts';

interface OutdoorLightProps {
  /** Hour of the day, 0 to 24. */
  readonly hours: number;
  readonly weather?: WeatherId;
}

/** How far the fog reaches on a bright day, in metres. */
const FOG = { near: 130, far: 440 } as const;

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
    fogNear: FOG.near * sheet.fogScale,
    fogFar: FOG.far * sheet.fogScale,
  };
}

export function OutdoorLight({ hours, weather = 'bright' }: OutdoorLightProps): React.JSX.Element {
  const sky = useMemo(() => outdoorSky(hours, weather), [hours, weather]);

  return (
    <group>
      <color attach="background" args={[sky.behind]} />
      <fog attach="fog" args={[sky.behind.getHex(), sky.fogNear, sky.fogFar]} />
      <hemisphereLight args={[sky.sky, sky.ground, sky.hemisphere]} />
      <ambientLight intensity={sky.fill} color={sky.sky} />
      <directionalLight
        position={[sky.sunPosition[0], sky.sunPosition[1], sky.sunPosition[2]]}
        intensity={sky.sunIntensity}
        color={sky.sun}
      />
    </group>
  );
}
