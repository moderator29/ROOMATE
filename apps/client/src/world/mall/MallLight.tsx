/**
 * The mall's light: the luminaires as a warm, even fill that does not
 * change with the hour; daylight through the skylight and the west glass
 * by day, with the sun casting the ribs' shadows down the atrium. The sky
 * the polished floor, the steel and the glass reflect is the render
 * foundation's (`RenderFoundation`, district `mall`); until its image has
 * arrived, a studio room stands in, so the floor is never without a
 * reflection.
 */

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Color, type MeshStandardMaterial, Object3D, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { outdoorSky } from '../OutdoorLight.tsx';
import { mallMaterials } from './mallMaterials.ts';

interface MallLightProps {
  readonly hour: number;
}

/** The luminaires: warm white, 3500 K or so, the same at noon and at midnight. */
const LAMPS = new Color('#ffe9cf');
const FLOOR_BOUNCE = new Color('#cbbfae');
/** The sky through the skylight after dark. */
const NIGHT_SKY = new Color('#0b1322');
const DAY_GLASS = new Color('#dbeaf0');
const NIGHT_GLASS = new Color('#122038');

export function MallLight({ hour }: MallLightProps): React.JSX.Element {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const sky = useMemo(() => outdoorSky(hour, 'bright'), [hour]);
  /* Daylight by the sun's height: full from mid-morning, none after dusk. */
  const daylight = Math.max(0, Math.min(1, Math.sin(((hour - 6) / 12) * Math.PI) * 2.5));
  /* The sun crosses from east to west on the south side of the sky, highest at one. */
  const sun = useMemo(() => {
    const arc = ((hour - 6) / 12) * Math.PI;
    const elevation = Math.max(0.12, Math.sin(arc)) * ((62 * Math.PI) / 180);
    const flat = Math.cos(elevation);
    return new Vector3(Math.cos(arc) * flat, Math.sin(elevation), -0.5 * flat)
      .normalize()
      .multiplyScalar(90);
  }, [hour]);
  const target = useMemo(() => new Object3D(), []);

  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04).texture;
    /* Only as a stand-in: the foundation's sky replaces it when it arrives. */
    scene.environment ??= environment;
    return () => {
      if (scene.environment === environment) scene.environment = null;
      environment.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    scene.background = NIGHT_SKY.clone().lerp(sky.behind, daylight);
    /* After dark the skylight is a deep blue roof, not a pale one. */
    const skylight = mallMaterials().byKey.skyGlass as MeshStandardMaterial;
    skylight.color.copy(NIGHT_GLASS).lerp(DAY_GLASS, daylight);
    skylight.opacity = 0.3 + (1 - daylight) * 0.45;
  }, [scene, sky, daylight]);

  return (
    <>
      <hemisphereLight args={[LAMPS, FLOOR_BOUNCE, 0.3 + daylight * 0.37]} />
      <ambientLight color={LAMPS} intensity={0.08} />
      <primitive object={target} position={[0, 0, 0]} />
      <directionalLight
        target={target}
        position={[sun.x, sun.y, sun.z]}
        color={sky.sun}
        intensity={sky.sunIntensity * 2.6 * daylight}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-camera-near={10}
        shadow-camera-far={220}
      />
    </>
  );
}
