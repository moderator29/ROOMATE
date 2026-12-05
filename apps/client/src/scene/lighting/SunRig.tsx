/**
 * The whole light rig: one hemisphere for the soft daylight fill and one sun
 * for the gentle shadows, exactly the budget the references need. No image
 * based lighting, so there is nothing to download and nothing to decode.
 *
 * The hour it is given moves the sun and tints everything. Interior warmth is
 * painted into the room as emissive geometry, not lit, so the inside stays
 * warmer than the sky whatever the clock says.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { DirectionalLight, HemisphereLight, Object3D } from 'three';
import { IDLE, LIGHT_POOL } from '@roomate/content';
import { setPoolStrength } from '../props/materials.ts';
import { Backdrop } from './Backdrop.tsx';
import { skyAt } from './timeOfDay.ts';

export interface SunRigProps {
  /** The hour of the day, 0 to 24. Agent A3's clock drives this. */
  readonly hours: number;
  /** The middle of the flat, which the sun and its shadow camera aim at. */
  readonly centre: readonly [number, number];
  /** Half-width of the shadow camera, in metres. */
  readonly reach?: number;
}

export function SunRig({ hours, centre, reach = 12 }: SunRigProps): React.JSX.Element {
  const sky = useMemo(() => skyAt(hours, centre), [hours, centre]);
  const fill = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const aim = useRef<Object3D>(null);

  // How far into the night it is: nothing to do with the clock face, only
  // with how little sun there is. The city's windows burn by it.
  const night = 1 - Math.min(1, Math.max(0, sky.sunIntensity / LIGHT_POOL.fullDaySun));

  // The painted pools of warm light are geometry, so they cannot know the
  // time: at noon they all but disappear, at night they are the room's only
  // warmth. One pass over a few dozen materials, only when the hour moves.
  useEffect(() => setPoolStrength(sky.sunIntensity), [sky.sunIntensity]);

  // Point the sun, and its shadow camera, at the middle of the flat rather
  // than at the world origin, which is a corner of it.
  useEffect(() => {
    if (sun.current && aim.current) sun.current.target = aim.current;
  }, []);

  // The room breathes: a very slow swell on the fill, far too slow to notice
  // directly and just enough that a still frame never looks frozen.
  useFrame(({ clock }) => {
    const breath = Math.sin((clock.elapsedTime / IDLE.breathSeconds) * Math.PI * 2);
    if (fill.current) fill.current.intensity = sky.hemisphere * (1 + breath * IDLE.breathDepth);
    if (sun.current) sun.current.intensity = sky.sunIntensity * (1 - breath * IDLE.breathDepth);
  });

  return (
    <>
      {/* The flat clear colour under the gradient, in case nothing draws. */}
      <color attach="background" args={[sky.backdrop]} />
      <Backdrop sky={sky} night={night} />
      <object3D ref={aim} position={[centre[0], 0, centre[1]]} />
      <hemisphereLight ref={fill} args={[sky.sky, sky.ground, sky.hemisphere]} />
      <directionalLight
        ref={sun}
        position={[sky.sunPosition[0], sky.sunPosition[1], sky.sunPosition[2]]}
        color={sky.sun}
        intensity={sky.sunIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-bias={-0.0015}
      />
    </>
  );
}
