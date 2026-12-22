/**
 * Turns down the light that comes from everywhere (the page's ambient and
 * sky lights, and what surfaces take from the surroundings), so that a sun
 * through a window makes real brights and darks. The photographer's stage
 * only; everything is put back when the shot is over.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { AmbientLight, HemisphereLight } from 'three';

export function RoomLight({ share }: { readonly share: number }): null {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const was = scene.environmentIntensity;
    const lamps: { readonly lamp: AmbientLight | HemisphereLight; readonly own: number }[] = [];
    scene.traverse((node) => {
      if (node instanceof AmbientLight || node instanceof HemisphereLight)
        lamps.push({ lamp: node, own: node.intensity });
    });
    scene.environmentIntensity = was * share;
    for (const { lamp, own } of lamps) lamp.intensity = own * share;
    return () => {
      scene.environmentIntensity = was;
      for (const { lamp, own } of lamps) lamp.intensity = own;
    };
  }, [scene, share]);
  return null;
}
