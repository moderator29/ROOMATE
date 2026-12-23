/**
 * The light of the coast, from the hour: one shadowing key light along the
 * city's sun (the moon after dusk), a hemisphere fill from the open sky,
 * and the background and fog set to the horizon colour so buildings fade
 * into the same haze as the sea.
 *
 * Matching `ref-level-crossing-sea.png`: a low warm sun behind the subject,
 * long soft shadows across the asphalt, a cool lift in the shade.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Object3D, Vector3, type DirectionalLight } from 'three';
import { SEA_TIERS, SKY_FILL, type DeviceTier } from '@roomate/content';
import { seaSkyAt } from './seaSkyState.ts';

export interface CoastLightProps {
  readonly hours: number;
  /** What the shadows are centred on: the player, or the middle of the place. */
  readonly target?: readonly [number, number, number] | undefined;
  /** Half-width of the shadow camera, metres. */
  readonly reach?: number;
  /** Follow the camera instead of a fixed target. */
  readonly followCamera?: boolean;
  readonly tier?: DeviceTier;
  /** Fog from `near` to `far`, metres, in the horizon's colour; null for none. */
  readonly fog?: { readonly near: number; readonly far: number } | null;
}

/** How far out along the light's direction the light itself stands. */
const LIGHT_DISTANCE = 120;

export function CoastLight({
  hours,
  target = [0, 0, 0],
  reach = 45,
  followCamera = false,
  tier = 'mid',
  fog = { near: 90, far: 900 },
}: CoastLightProps): React.JSX.Element {
  const sky = useMemo(() => seaSkyAt(hours), [hours]);
  const light = useRef<DirectionalLight>(null);
  const aim = useMemo(() => new Object3D(), []);
  const focus = useMemo(() => new Vector3(), []);
  const mapSize = SEA_TIERS[tier].shadowMap;

  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target = aim;
    l.shadow.radius = 3;
    l.shadow.normalBias = 0.03;
    l.shadow.bias = -0.0004;
  }, [aim]);

  useFrame(({ camera }) => {
    const l = light.current;
    if (!l) return;
    if (followCamera) focus.set(camera.position.x, 0, camera.position.z);
    else focus.set(target[0], target[1], target[2]);
    // Snap to shadow texels so shadows do not crawl as the focus moves.
    const texel = (reach * 2) / mapSize;
    focus.x = Math.round(focus.x / texel) * texel;
    focus.z = Math.round(focus.z / texel) * texel;
    aim.position.copy(focus);
    aim.updateMatrixWorld();
    // Keep a little light even with the key under the horizon, so shadows fade, not flip.
    const dir = sky.keyDirection.clone();
    dir.y = Math.max(dir.y, 0.035);
    dir.normalize();
    l.position.copy(focus).addScaledVector(dir, LIGHT_DISTANCE);
  });

  return (
    <>
      <color attach="background" args={[sky.horizon]} />
      {fog ? <fog attach="fog" args={[sky.horizon.getHex(), fog.near, fog.far]} /> : null}
      <hemisphereLight args={[SKY_FILL.sky, SKY_FILL.ground, sky.fill]} />
      <directionalLight
        ref={light}
        color={sky.keyColour}
        intensity={sky.keyIntensity}
        castShadow
        shadow-mapSize={[mapSize, mapSize]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={1}
        shadow-camera-far={LIGHT_DISTANCE * 2}
      />
    </>
  );
}
