/**
 * The air between the camera and the far end of the frame (`HIGH-GEN-UPGRADE`
 * item 5): height fog that lies on the ground and thins going up
 * (`../heightFog.ts`), tinted to the sky at that hour so distance goes pale
 * and blue at noon, amber at golden hour, violet at dusk; never grey.
 *
 * A density of 0 (an interior) is no fog at all. The scene's own fog is put
 * back when this unmounts.
 */

import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { FogExp2, type Fog } from 'three';
import { installHeightFog } from '../heightFog.ts';

interface AtmosphereProps {
  readonly colour: string;
  readonly density: number;
}

export function Atmosphere({ colour, density }: AtmosphereProps): null {
  const scene = useThree((state) => state.scene);
  const fog = useRef<FogExp2 | null>(null);

  useEffect(() => {
    installHeightFog();
    const before: Fog | FogExp2 | null = scene.fog;
    return () => {
      scene.fog = before;
      fog.current = null;
    };
  }, [scene]);

  useEffect(() => {
    if (density <= 0) {
      scene.fog = null;
      return;
    }
    fog.current ??= new FogExp2(colour, density);
    fog.current.color.set(colour);
    fog.current.density = density;
    scene.fog = fog.current;
  }, [scene, colour, density]);

  return null;
}
