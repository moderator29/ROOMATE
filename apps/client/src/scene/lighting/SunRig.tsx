/**
 * The whole light rig: one hemisphere for the soft daylight fill, one bounce
 * term for the light the green walls throw back into the room, and one sun
 * for the gentle shadows. No image based lighting, so there is nothing to
 * download and nothing to decode.
 *
 * Matching reference 04: the daylight there is soft and even, the shade under
 * a chair is a warm grey-green rather than a hole, and the walls colour
 * everything standing near them. A hemisphere alone gives the first of those
 * and none of the other two, which is why the room read flat and the raccoon
 * read as a silhouette. The bounce is an ambient term tinted with the wall
 * green, and the sun's shadows are widened and lifted so they settle a prop
 * on the floor instead of stamping it.
 *
 * The hour it is given moves the sun and tints everything. Interior warmth is
 * painted into the room as emissive geometry, not lit, so the inside stays
 * warmer than the sky whatever the clock says.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Color,
  type AmbientLight,
  type Camera,
  type DirectionalLight,
  type HemisphereLight,
  type Object3D,
} from 'three';
import { IDLE, LIGHT_POOL, PALETTE, ROOM_SHADOW } from '@roomate/content';
import type { BodyHere } from '../bodiesHere.ts';
import { BodyShades } from '../home/BodyShades.tsx';
import { setPoolStrength } from '../props/materials.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { takeShadowOnly } from '../../render/shadowOnly.ts';
import { useStillShadows } from '../../render/useStillShadows.ts';
import { Backdrop } from './Backdrop.tsx';
import { skyAt } from './timeOfDay.ts';

/**
 * The light the room throws back at itself.
 *
 * These are scene tuning and would be better off in `packages/content` beside
 * `TIME_OF_DAY`; that package belongs to another agent this pass, so they are
 * named constants here and flagged in the report.
 */
const BOUNCE = {
  /**
   * The wall green and the plank floor, mixed: what a surface in shade in
   * reference 04 is actually lit by. Warmer and far lighter than the
   * hemisphere's outdoor ground colour.
   */
  colour: new Color(PALETTE.wallGreen).lerp(new Color(PALETTE.floorPale), 0.55),
  /** As a fraction of the hemisphere fill, so it follows the hour by itself. */
  ofFill: 0.42,
  /** The hemisphere's own underside is pulled towards the floor it is over. */
  groundMix: 0.5,
} as const;

const FLOOR_BOUNCE = new Color(PALETTE.floorPale);

/**
 * Shadows, matched to the references: wide and soft, and never black.
 *
 * `radius` is in shadow-map texels, so it is scaled to the tier's map size.
 * `intensity` leaves a fifth of the fill in the darkest part of a shadow,
 * which is what stops a chair leg reading as a hole cut in the floor.
 */
const SHADOW = {
  /** The blur, in texels, on a map of `radiusAt` texels: scaled with the map, it looks the same. */
  radius: 4.5,
  radiusAt: 2048,
  intensity: 0.78,
  bias: -0.0008,
  normalBias: 0.02,
} as const;

export interface SunRigProps {
  /** The hour of the day, 0 to 24. Agent A3's clock drives this. */
  readonly hours: number;
  /** The middle of the flat, which the sun and its shadow camera aim at. */
  readonly centre: readonly [number, number];
  /** Half-width of the shadow camera, in metres. */
  readonly reach?: number;
  /**
   * True when the camera is looking into a room. The backdrop then drops the
   * sky and the skyline for a neutral surround: indoors, above a wall, is the
   * rest of the building and not the weather.
   */
  readonly indoors?: boolean;
  /** Haze from `near` to `far` metres, so a ground that runs on is lost in it. */
  readonly haze?: { readonly near: number; readonly far: number } | undefined;
  /** Dev only: no sky, and a magenta clear colour, so void can be counted. */
  readonly voidProbe?: boolean;
  /**
   * How much of the sky fill and of the sun to keep, for a scene that lights
   * itself with real lamps (`HomeLightLook`). Both default to all of it.
   */
  readonly fillScale?: number;
  readonly sunScale?: number;
}

/** What nothing-drawn looks like under `voidProbe`: a colour no scene uses. */
const VOID_PROBE = '#ff00ff';

export function SunRig({
  hours,
  centre,
  reach = 12,
  indoors = false,
  haze,
  voidProbe = false,
  fillScale = 1,
  sunScale = 1,
}: SunRigProps): React.JSX.Element {
  const sky = useMemo(() => skyAt(hours, centre), [hours, centre]);
  const fill = useRef<HemisphereLight>(null);
  const bounce = useRef<AmbientLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const aim = useRef<Object3D>(null);
  const { homeShadowMapSize } = useGraphicsTier().settings;
  /* A scene lit by its own lamps turns the sun down, and its lamps need every caster. */
  useStillShadows(sun, sunScale === 1);

  /* A public room is full of people and its map covers twelve metres of it: their thinnest copies throw the shadows. */
  const scene = useThree((state) => state.scene);
  useEffect(
    () =>
      sunScale === 1 && sun.current !== null
        ? takeShadowOnly(scene, sun.current, ROOM_SHADOW.ownWithinM)
        : undefined,
    [scene, sunScale],
  );

  /* Whoever the map does not show: too far from the camera for a shadow of his own, or past its edge. */
  const shadeOf = useCallback(
    (body: BodyHere, camera: Camera): number => {
      const { ownWithinM, easeM } = ROOM_SHADOW;
      const off = Math.hypot(
        body.x - camera.position.x,
        camera.position.y,
        body.z - camera.position.z,
      );
      const past = Math.max(Math.abs(body.x - centre[0]), Math.abs(body.z - centre[1]));
      return Math.min(1, Math.max(0, (off - ownWithinM) / easeM + 1, (past - reach) / easeM + 1));
    },
    [centre, reach],
  );

  // The hemisphere's underside is the ground outside; indoors it is the pale
  // plank floor, so it is pulled most of the way there.
  const ground = useMemo(
    () => sky.ground.clone().lerp(FLOOR_BOUNCE, BOUNCE.groundMix),
    [sky.ground],
  );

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

  // Soft, lifted shadows. Set here rather than as JSX props because `radius`
  // and `intensity` live on the shadow, not on the light.
  useEffect(() => {
    const light = sun.current;
    if (!light) return;
    light.shadow.radius = SHADOW.radius * (homeShadowMapSize / SHADOW.radiusAt);
    light.shadow.intensity = SHADOW.intensity;
    light.shadow.normalBias = SHADOW.normalBias;
    /* A map already made keeps its old size until it is let go. */
    light.shadow.map?.dispose();
    light.shadow.map = null;
  }, [homeShadowMapSize]);

  // The room breathes: a very slow swell on the fill, far too slow to notice
  // directly and just enough that a still frame never looks frozen.
  useFrame(({ clock }) => {
    const breath = Math.sin((clock.elapsedTime / IDLE.breathSeconds) * Math.PI * 2);
    const swell = sky.hemisphere * fillScale * (1 + breath * IDLE.breathDepth);
    if (fill.current) fill.current.intensity = swell;
    if (bounce.current) bounce.current.intensity = swell * BOUNCE.ofFill;
    if (sun.current) {
      sun.current.intensity = sky.sunIntensity * sunScale * (1 - breath * IDLE.breathDepth);
    }
  });

  return (
    <>
      {/* The flat clear colour under the gradient, in case nothing draws. */}
      <color attach="background" args={[voidProbe ? VOID_PROBE : sky.backdrop]} />
      {voidProbe ? null : <Backdrop sky={sky} night={night} indoors={indoors} />}
      {haze === undefined ? null : (
        <fog attach="fog" args={[sky.backdrop.getHex(), haze.near, haze.far]} />
      )}
      {sunScale === 1 ? <BodyShades dark={ROOM_SHADOW.shade} sizeFor={shadeOf} /> : null}
      <object3D ref={aim} position={[centre[0], 0, centre[1]]} />
      <hemisphereLight ref={fill} args={[sky.sky, ground, sky.hemisphere * fillScale]} />
      {/* The green walls lighting each other, and everything between them. */}
      <ambientLight
        ref={bounce}
        color={BOUNCE.colour}
        intensity={sky.hemisphere * fillScale * BOUNCE.ofFill}
      />
      <directionalLight
        ref={sun}
        position={[sky.sunPosition[0], sky.sunPosition[1], sky.sunPosition[2]]}
        color={sky.sun}
        intensity={sky.sunIntensity * sunScale}
        castShadow={sunScale > 0}
        shadow-mapSize={[homeShadowMapSize, homeShadowMapSize]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-bias={SHADOW.bias}
      />
    </>
  );
}
