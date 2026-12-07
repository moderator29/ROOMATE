/**
 * The mark on the floor under the thing you are about to use.
 *
 * Every interaction in the flat answered in the HUD and nowhere in the room:
 * a tag appeared over an object, and the object itself did not move, light
 * up or acknowledge you. A player looking at the raccoon rather than at the
 * corners of the screen could walk past the fridge and never know it was
 * offering anything.
 *
 * So the nearest interactable gets a ring laid on the floor around it. It
 * eases on as you come into reach and breathes while it waits. It is one
 * ring, two triangles wide, drawn unlit: no light, no second material, no
 * shadow pass.
 *
 * **The mark's job ends the moment the action starts.** It is a pointer —
 * *this is the thing you are about to use* — and once the raccoon is using
 * it the question has been answered. A ring left turning round a sofa he is
 * already sitting on is the founder's "it feels like it is buffering" drawn
 * on the floor instead of in the HUD, and `docs/screens/laneP/
 * phone-sit-sofa.png` is that exact frame. The one exception is a real task
 * — cooking, a wash load, a shift — where the wait is the point and the
 * turning ring is what makes it one. `showsRing` in `packages/content`
 * already draws that line for the HUD card, and this reads the same answer,
 * so the floor and the card can never disagree.
 *
 * The props themselves are merged by colour into a handful of meshes, so
 * highlighting one of them in its own material is not available without
 * giving up the merge. A ring on the floor is the cheaper and clearer
 * answer, and it reads from the fixed three-quarter camera.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Mesh, type MeshBasicMaterial } from 'three';
import { FLAT_3B, PROPS } from '@roomate/content';
import { useGameStore } from './store.ts';

/**
 * How the ring behaves. Tuning, and so really `packages/content` material;
 * that package belongs to another agent this pass, so it is named here and
 * flagged in the report. Metres, seconds and opacity.
 */
const RING = {
  /** Clear of the prop's own footprint, so it reads as a ring round it. */
  margin: 0.26,
  /** Never a dot under a mug, never a halo round a sofa. */
  minRadius: 0.34,
  maxRadius: 1.15,
  thickness: 0.07,
  /** Just off the floor, over the painted shadows and light pools. */
  height: 0.016,
  /** Resting opacity, and what a running action lifts it to. */
  idle: 0.5,
  busy: 0.92,
  /** The breath, and the turn while an action runs. */
  pulseSeconds: 1.9,
  pulseDepth: 0.22,
  spinPerSecond: 0.8,
  /** How fast it fades in and out, in reciprocal seconds. */
  fade: 9,
} as const;

export function FocusRing(): React.JSX.Element {
  const nearby = useGameStore((s) => s.nearby);
  const action = useGameStore((s) => s.action);
  const approachId = useGameStore((s) => s.approach?.objectId ?? null);
  const ring = useRef<Mesh>(null);
  const shown = useRef(0);

  /*
   * The object the ring belongs to: the task being waited on, else whatever
   * the raccoon is walking over to, else the nearest thing in reach.
   *
   * The walk matters most of the three. A player who taps Chores in the
   * bedroom watches their raccoon set off across the flat, and the ring is
   * what tells them where he is going before he gets there.
   */
  const target = useMemo(() => {
    /*
     * An everyday verb takes the mark away with it. Sitting, opening a
     * door, taking something off a shelf: he is doing it, he is the subject
     * of the frame, and a ring round his feet is noise over the top of it.
     */
    if (action !== null && !action.showRing) return null;
    const id = action?.objectId ?? approachId ?? nearby[0]?.objectId;
    if (id === undefined) return null;
    const object = FLAT_3B.objects.find((o) => o.id === id);
    if (!object) return null;
    const reach = Math.max(object.width, object.depth) / 2 + RING.margin;
    return {
      x: object.x,
      z: object.z,
      radius: Math.min(Math.max(reach, RING.minRadius), RING.maxRadius),
    };
  }, [action, approachId, nearby]);

  useFrame(({ clock }, delta) => {
    const mesh = ring.current;
    if (!mesh) return;

    // Chase 1 while there is something to point at and 0 while there is not,
    // frame-rate independently, so arriving in reach never pops.
    const step = 1 - Math.exp(-RING.fade * delta);
    shown.current += ((target ? 1 : 0) - shown.current) * step;
    mesh.visible = shown.current > 0.01;
    if (!mesh.visible) return;

    if (target) {
      mesh.position.set(target.x, RING.height, target.z);
      mesh.scale.setScalar(target.radius);
    }

    const breath = Math.sin((clock.elapsedTime / RING.pulseSeconds) * Math.PI * 2);
    const base = action ? RING.busy : RING.idle;
    const material = mesh.material as MeshBasicMaterial;
    material.opacity = shown.current * base * (1 + breath * RING.pulseDepth);
    mesh.rotation.z = action ? -clock.elapsedTime * RING.spinPerSecond : 0;
  });

  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={3}>
      {/* Unit radius: the frame loop scales it to whatever it is ringing. */}
      <ringGeometry args={[1 - RING.thickness, 1, 48]} />
      <meshBasicMaterial
        color={PROPS.gold}
        transparent
        opacity={0}
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}
