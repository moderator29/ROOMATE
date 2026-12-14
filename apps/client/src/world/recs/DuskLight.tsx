/**
 * The time-of-day rig with a blue hour held in it (W-05).
 *
 * By day and at full night this is the game's own outdoor rig, untouched:
 * `outdoorSky` gives the sun, the fills and the sky. Between sunset and full
 * night it mixes in the blue-hour palette by `blueHourAt`: a deep blue sky
 * with a glowing horizon, a cool fill bright enough that walls still read,
 * and the last warm ember of the sun. The sky is drawn as a dome with the
 * horizon band in it, so the hour is seen in the sky and not only in the
 * light.
 *
 * Lane 2 owns the rig. Adoption: `docs/design/recs/W-05.md`.
 */

import { useMemo } from 'react';
import { BackSide, CanvasTexture, Color, SRGBColorSpace } from 'three';
import { BLUE_HOUR } from '@roomate/content';
import { blueHourAt } from '@roomate/sim';
import { outdoorSky } from '../OutdoorLight.tsx';

interface DuskLightProps {
  readonly hours: number;
  /** Leave the sky dome out: the void probe needs to see past it. */
  readonly bare?: boolean;
}

export interface DuskSky {
  readonly zenith: Color;
  readonly horizon: Color;
  readonly sun: Color;
  readonly sunIntensity: number;
  readonly sunPosition: readonly [number, number, number];
  readonly fillSky: Color;
  readonly fillGround: Color;
  readonly hemisphere: number;
  readonly ambient: number;
  readonly fogNear: number;
  readonly fogFar: number;
}

/** The hour's light with the blue hour mixed in. Pure. */
export function duskSky(hours: number): DuskSky {
  const base = outdoorSky(hours, 'bright');
  const state = blueHourAt(hours, BLUE_HOUR);
  const blue = state.blue;
  const zenith = base.behind.clone().multiplyScalar(0.82).lerp(new Color(BLUE_HOUR.zenith), blue);
  const horizon = base.behind
    .clone()
    .lerp(new Color('#ffffff'), 0.25 * (1 - state.night))
    .lerp(new Color(BLUE_HOUR.horizon), blue * (1 - state.progress * 0.55));
  return {
    zenith,
    horizon,
    sun: base.sun.clone().lerp(new Color(BLUE_HOUR.ember), blue),
    sunIntensity:
      base.sunIntensity * (1 - blue) + BLUE_HOUR.emberStrength * blue * (1 - state.progress),
    /* The ember comes from low on the horizon, wherever the hour's own sun was heading. */
    sunPosition: [
      base.sunPosition[0],
      base.sunPosition[1] * (1 - blue * 0.75),
      base.sunPosition[2],
    ],
    fillSky: base.sky.clone().lerp(new Color(BLUE_HOUR.fill), blue),
    fillGround: base.ground.clone().lerp(new Color(BLUE_HOUR.ground), blue),
    hemisphere: base.hemisphere * (1 - blue) + BLUE_HOUR.fillStrength * blue,
    /* The sun is gone, so the fill carries the scene: the blue hour is not dark. */
    ambient: base.fill + 0.45 * blue,
    /* Haze: the far city is there, and soft. */
    fogNear: 90,
    fogFar: 1500,
  };
}

function skyTexture(sky: DuskSky): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context !== null) {
    /*
     * Top of the dome to the bottom. The horizon is half way down; the glow
     * is a narrow band on it, and the sky is its own colour by fifteen
     * degrees up, which is all a street-level camera ever sees of it.
     */
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, `#${sky.zenith.getHexString()}`);
    gradient.addColorStop(0.36, `#${sky.zenith.clone().lerp(sky.horizon, 0.12).getHexString()}`);
    gradient.addColorStop(0.44, `#${sky.zenith.clone().lerp(sky.horizon, 0.45).getHexString()}`);
    gradient.addColorStop(0.495, `#${sky.horizon.getHexString()}`);
    gradient.addColorStop(0.52, `#${sky.horizon.clone().lerp(sky.zenith, 0.5).getHexString()}`);
    gradient.addColorStop(1, `#${sky.horizon.clone().lerp(sky.zenith, 0.6).getHexString()}`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4, 256);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function DuskLight({ hours, bare = false }: DuskLightProps): React.JSX.Element {
  const sky = useMemo(() => duskSky(hours), [hours]);
  const texture = useMemo(() => skyTexture(sky), [sky]);
  const haze = useMemo(() => sky.horizon.clone().lerp(sky.zenith, 0.55), [sky]);

  return (
    <group>
      <color attach="background" args={[haze]} />
      <fog attach="fog" args={[haze.getHex(), sky.fogNear, sky.fogFar]} />
      {bare ? null : (
        <mesh renderOrder={-10} frustumCulled={false}>
          <sphereGeometry args={[2200, 24, 16]} />
          <meshBasicMaterial
            map={texture}
            side={BackSide}
            fog={false}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
      <hemisphereLight args={[sky.fillSky, sky.fillGround, sky.hemisphere]} />
      <ambientLight intensity={sky.ambient} color={sky.fillSky} />
      <directionalLight
        position={[sky.sunPosition[0], sky.sunPosition[1], sky.sunPosition[2]]}
        intensity={sky.sunIntensity}
        color={sky.sun}
      />
    </group>
  );
}
