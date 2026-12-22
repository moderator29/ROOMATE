/**
 * A district's sun, sky fill and air: the city's own sun and sky for the
 * hour (`OUTDOOR_SUN`, through `../sea/seaSkyState.ts`), the same strength
 * and colour as on Market Row, so walking from one place to the next never
 * changes the light. The fog starts far out so the near world keeps its
 * colour while islands and hills fade into the horizon.
 *
 * The shadow camera follows the view, snapped to its own texels so edges
 * never crawl as the camera moves.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { type DirectionalLight, Object3D, Vector3 } from 'three';
import { DISTRICT_LIGHT, SKY_FILL } from '@roomate/content';
import { seaSkyAt } from '../sea/seaSkyState.ts';

export interface DistrictLightProps {
  readonly hours: number;
  /** Half-width of the shadow camera, metres. */
  readonly reach?: number;
  readonly shadowMapSize?: number;
  /** Where the fog starts and closes, metres: the district's own air. */
  readonly fogNear?: number;
  readonly fogFar?: number;
  /** Rain over the coast, 0 to 1: the sun dims behind cloud (`CITY_SKY_VEIL`). */
  readonly wet?: number;
}

const DISTANCE = 160;

export function DistrictLight({
  hours,
  reach = 55,
  shadowMapSize = 2048,
  fogNear = DISTRICT_LIGHT.fogNear,
  fogFar = DISTRICT_LIGHT.fogFar,
  wet = 0,
}: DistrictLightProps): React.JSX.Element {
  const sky = useMemo(() => seaSkyAt(hours, wet), [hours, wet]);
  const scene = useThree((state) => state.scene);
  const light = useRef<DirectionalLight>(null);
  const aim = useMemo(() => new Object3D(), []);
  const ahead = useMemo(() => new Vector3(), []);
  const focus = useMemo(() => new Vector3(), []);
  const L = DISTRICT_LIGHT;

  useEffect(() => {
    const l = light.current;
    if (l === null) return;
    l.target = aim;
    l.shadow.normalBias = 0.035;
    l.shadow.bias = -0.0003;
    l.shadow.radius = 2;
    /* The bounds are set as props, but the projection is only rebuilt on
       request: without this the shadow box stays three's default ten metres. */
    l.shadow.camera.updateProjectionMatrix();
  }, [aim, reach, shadowMapSize]);

  useEffect(() => {
    const before = scene.environmentIntensity;
    scene.environmentIntensity = L.environment * (1 - sky.night * 0.85);
    return () => {
      scene.environmentIntensity = before;
    };
  }, [scene, sky.night, L.environment]);

  useFrame(({ camera }) => {
    const l = light.current;
    if (l === null) return;
    /* Centre the shadows where the eye looks: where the view meets the
       ground, or a little ahead of a camera that looks out to the horizon. */
    camera.getWorldDirection(ahead);
    const toGround = ahead.y < -0.05 ? camera.position.y / -ahead.y : Infinity;
    if (toGround < reach * 4) {
      focus.copy(camera.position).addScaledVector(ahead, toGround);
    } else {
      ahead.y = 0;
      ahead.normalize().multiplyScalar(reach * 0.55);
      focus.set(camera.position.x + ahead.x, 0, camera.position.z + ahead.z);
    }
    focus.y = 0;
    const texel = (reach * 2) / shadowMapSize;
    focus.x = Math.round(focus.x / texel) * texel;
    focus.z = Math.round(focus.z / texel) * texel;
    aim.position.copy(focus);
    aim.updateMatrixWorld();
    const dir = sky.keyDirection.clone();
    dir.y = Math.max(dir.y, 0.04);
    l.position.copy(focus).addScaledVector(dir.normalize(), DISTANCE);
  });

  return (
    <>
      <fog attach="fog" args={[sky.horizon.getHex(), fogNear, fogFar]} />
      <hemisphereLight args={[SKY_FILL.sky, SKY_FILL.ground, sky.fill]} />
      <directionalLight
        ref={light}
        color={sky.keyColour}
        intensity={sky.keyIntensity}
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={1}
        shadow-camera-far={DISTANCE * 2}
      />
    </>
  );
}
