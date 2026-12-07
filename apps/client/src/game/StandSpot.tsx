/**
 * The mark on the floor that says where to stand.
 *
 * Every object in the flat carries an `interactAt` — the spot a raccoon has
 * to be on to use it — and it has been in the data since the first week and
 * drawn nowhere. So a player across the room from the fridge was told
 * nothing: no "go closer", no direction, no place to go. His words:
 * *"it should tell them to go close and a direction stuffs on the floor to
 * the right place should show"*.
 *
 * This draws it: a disc with a chevron pointing the way the raccoon will be
 * facing when he gets there, on the floor, breathing. It shows while a walk
 * is in flight — so you can see where he is going before he arrives — and
 * while the button is offering something out of reach, which is the moment
 * the player needs to be told to move. It goes the instant he is standing
 * on it, because then the thing itself is what he should be looking at.
 *
 * Pale rather than gold on purpose: the focus ring round the object itself
 * is gold, and two gold marks a foot apart read as one smear.
 *
 * Two meshes, drawn unlit with no shadow and no second light: two draw
 * calls whenever it is on screen, none when it is not.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { FLAT_3B, GO_TO, PALETTE } from '@roomate/content';
import { useGameStore } from './store.ts';

/** How fast it fades in and out, in reciprocal seconds. Matches the ring. */
const FADE = 9;

export function StandSpot(): React.JSX.Element {
  const approachId = useGameStore((s) => s.approach?.objectId ?? null);
  const within = useGameStore((s) => s.within);
  const nearby = useGameStore((s) => s.nearby);
  const group = useRef<Group>(null);
  const disc = useRef<Mesh>(null);
  const arrow = useRef<Mesh>(null);
  const shown = useRef(0);

  /*
   * Where he is walking to, else where the button is offering to send him.
   * Nothing at all once something is in reach: he is already standing where
   * he needs to be, and a mark under his feet then is just noise.
   */
  const spot = useMemo(() => {
    const id = approachId ?? (nearby.length === 0 ? within[0]?.objectId : undefined);
    if (id === undefined) return null;
    const object = FLAT_3B.objects.find((o) => o.id === id);
    if (!object) return null;
    const at = object.interactAt;
    if (at === undefined) return null;
    return { x: at.x, z: at.z, facing: (at.facing * Math.PI) / 180 };
  }, [approachId, nearby, within]);

  useFrame(({ clock }, delta) => {
    const root = group.current;
    const ring = disc.current;
    const point = arrow.current;
    if (!root || !ring || !point) return;

    const step = 1 - Math.exp(-FADE * delta);
    shown.current += ((spot ? 1 : 0) - shown.current) * step;
    root.visible = shown.current > 0.01;
    if (!root.visible) return;

    if (spot) {
      root.position.set(spot.x, GO_TO.markHeight, spot.z);
      // The chevron points the way he will face once he is standing here,
      // so the mark says which way round to stand as well as where.
      root.rotation.z = -spot.facing;
    }

    const breath = Math.sin((clock.elapsedTime / GO_TO.pulseSeconds) * Math.PI * 2);
    const opacity = shown.current * GO_TO.markOpacity * (1 + breath * GO_TO.pulseDepth);
    (ring.material as MeshBasicMaterial).opacity = opacity;
    (point.material as MeshBasicMaterial).opacity = opacity;
    ring.scale.setScalar(1 + breath * 0.04);
  });

  return (
    <group ref={group} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={3}>
      <mesh ref={disc}>
        <ringGeometry args={[GO_TO.markRadius * 0.62, GO_TO.markRadius, 36]} />
        <meshBasicMaterial
          color={PALETTE.trimWhite}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {/* The chevron, a flat triangle just inside the ring. */}
      <mesh ref={arrow} position={[0, GO_TO.markRadius * 0.34, 0.001]}>
        <circleGeometry args={[GO_TO.markRadius * 0.3, 3]} />
        <meshBasicMaterial
          color={PALETTE.trimWhite}
          transparent
          opacity={0}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
