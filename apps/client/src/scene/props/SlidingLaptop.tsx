/** A laptop that comes to whoever sits down to it (`laptopSlide.ts`). */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import type { Vec3 } from './shapes.tsx';
import { LaptopSlide } from './laptopSlide.ts';

interface SlidingLaptopProps {
  readonly id: string;
  /** Where it stands when nobody uses it. */
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly children: React.ReactNode;
}

export function SlidingLaptop({
  id,
  position,
  rotation,
  children,
}: SlidingLaptopProps): React.JSX.Element {
  const group = useRef<Group>(null);
  const slide = useRef<LaptopSlide | null>(null);
  useEffect(() => {
    const [x, y, z] = position;
    const own = new LaptopSlide(id, { x, z, facing: rotation[1] });
    slide.current = own;
    group.current?.position.set(x, y, z);
    group.current?.rotation.set(0, rotation[1], 0);
    return () => own.remove();
  }, [id, position, rotation]);
  useFrame((_, seconds) => {
    const own = slide.current;
    if (own === null || group.current === null || !own.step(Math.min(seconds, 0.1))) return;
    group.current.position.x = own.pose.x;
    group.current.position.z = own.pose.z;
    group.current.rotation.y = own.pose.facing;
  });
  return (
    <group ref={group} name={id} position={position} rotation={rotation}>
      {children}
    </group>
  );
}
