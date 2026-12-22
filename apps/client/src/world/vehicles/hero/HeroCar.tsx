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

import { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import type { HeroLivery } from '@roomate/content';
import {
  PARKED,
  buildHeroCar,
  heroCarSource,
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
  /** The roof open, for ears. */
  readonly sunroof?: boolean;
  /** Read every frame. Absent: parked, doors shut. */
  readonly state?: { readonly current: HeroCarState };
  /** Given the built car, for a lens or a script that needs its nodes. */
  readonly rigRef?: { current: HeroCarRig | null };
  readonly children?: React.ReactNode;
}

export function HeroCar({
  livery,
  paint,
  sunroof = false,
  state,
  rigRef,
  children,
}: HeroCarProps): React.JSX.Element | null {
  const [source, setSource] = useState<HeroCarSource | null>(heroCarSource);
  useEffect(() => {
    if (source !== null) return undefined;
    let live = true;
    void loadHeroCar().then((loaded) => {
      if (live) setSource(loaded);
    });
    return () => {
      live = false;
    };
  }, [source]);

  const [rig, setRig] = useState<HeroCarRig | null>(null);
  /* Before the next frame is drawn, so a car handed from the kerb to the drive is never missing. */
  useLayoutEffect(() => {
    if (source === null) return undefined;
    const built = buildHeroCar(source, livery, paint, sunroof);
    poseHeroCar(built, state?.current ?? PARKED);
    setRig(built);
    if (rigRef !== undefined) rigRef.current = built;
    return () => {
      if (rigRef !== undefined && rigRef.current === built) rigRef.current = null;
      built.dispose();
    };
  }, [source, livery, paint, sunroof, rigRef, state]);

  useFrame(() => {
    if (rig !== null) poseHeroCar(rig, state?.current ?? PARKED);
  });

  if (rig === null) return null;
  return (
    <>
      <primitive object={rig.root} />
      {children === undefined ? null : createPortal(children, rig.riders)}
    </>
  );
}
