/**
 * The hero car in a scene.
 *
 *   <group position={[x, 0, z]} rotation-y={facing}>
 *     <HeroCar livery="taxi" state={stateRef} rigRef={rigRef}>
 *       <CharacterRig ... />   // seated in the car's own frame
 *     </HeroCar>
 *   </group>
 *
 * The car's place is its parent's. Its doors, wheels, steering, lamps and
 * body motion come from `state`, read every frame. Children are drawn in
 * the car's riders frame (its sprung motion, unscaled), so a raccoon on a seat rides the car's bounce and
 * roll, and seat anchors (`HERO_CAR.seats`) are constants, not per-frame
 * sums. The file streams in after first load; until it is here nothing is
 * drawn (the street's fleet still draws its own car where it stands).
 */

import { useEffect, useState } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import type { HeroLivery } from '@roomate/content';
import {
  PARKED,
  buildHeroCar,
  loadHeroCar,
  poseHeroCar,
  type HeroCarRig,
  type HeroCarSource,
  type HeroCarState,
} from './heroCar.ts';

export interface HeroCarProps {
  readonly livery: HeroLivery;
  /** Paint over the livery's own: an owned car's colour. */
  readonly paint?: string;
  /** Read every frame. Absent: parked, doors shut. */
  readonly state?: { readonly current: HeroCarState };
  /** Given the built car, for a lens or a script that needs its nodes. */
  readonly rigRef?: { current: HeroCarRig | null };
  readonly children?: React.ReactNode;
}

export function HeroCar({
  livery,
  paint,
  state,
  rigRef,
  children,
}: HeroCarProps): React.JSX.Element | null {
  const [source, setSource] = useState<HeroCarSource | null>(null);
  useEffect(() => {
    let live = true;
    void loadHeroCar().then((loaded) => {
      if (live) setSource(loaded);
    });
    return () => {
      live = false;
    };
  }, []);

  const [rig, setRig] = useState<HeroCarRig | null>(null);
  useEffect(() => {
    if (source === null) return;
    const built = buildHeroCar(source, livery, paint);
    poseHeroCar(built, state?.current ?? PARKED);
    setRig(built);
    if (rigRef !== undefined) rigRef.current = built;
    return () => {
      if (rigRef !== undefined && rigRef.current === built) rigRef.current = null;
      built.dispose();
    };
  }, [source, livery, paint, rigRef, state]);

  useFrame((_, delta) => {
    if (rig !== null) poseHeroCar(rig, state?.current ?? PARKED, delta);
  });

  if (rig === null) return null;
  return (
    <>
      <primitive object={rig.root} />
      {children === undefined ? null : createPortal(children, rig.riders)}
    </>
  );
}
