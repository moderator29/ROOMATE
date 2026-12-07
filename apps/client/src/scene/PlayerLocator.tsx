/**
 * The mark that keeps the eye on the raccoon when the camera lifts its head.
 *
 * The founder pinched out on his phone and got a city of roofs with no
 * character in it (`docs/refs/founder/04-camera-too-far.png`). Half of that
 * answer is the clamp in `cameraFraming.ts`, which stops the camera going so
 * far back that he stops being readable. The other half is this: a gold ring
 * on the floor under him and a small pin over his head, not there while he
 * fills the frame and coming in as the camera climbs, so a wide view is a
 * view of him and his street rather than a map.
 *
 * It is sized from the camera's own distance, so it is the same size on
 * screen wherever the camera is: the mark never grows into a dinner plate or
 * shrinks to nothing. Two meshes, and both are switched off — and so cost
 * nothing to draw — whenever the camera is close enough not to need them,
 * which is every frame of the game as it is normally played.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CAMERA_LOCATOR } from '@roomate/content';
import {
  MathUtils,
  type BufferGeometry,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import { useProfile } from '../state/profile.ts';
import { cameraView } from './cameraView.ts';

/** A mesh whose material this file declares, so its type is known. */
type GoldMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

/** How visible the locator is at a point on the ladder: none low, all high. */
export function locatorOpacity(position: number): number {
  const { from, to } = CAMERA_LOCATOR;
  const t = MathUtils.clamp((position - from) / Math.max(to - from, 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Below this it is not worth drawing, so it is not drawn. */
const INVISIBLE = 0.02;

export function PlayerLocator(): React.JSX.Element {
  const group = useRef<Group>(null);
  const ring = useRef<GoldMesh>(null);
  const pin = useRef<GoldMesh>(null);
  const reducedMotion = useProfile((s) => s.settings.reducedMotion);
  /** The clock for the breath, stepped by the frame delta rather than read. */
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    const node = group.current;
    const ringNode = ring.current;
    const pinNode = pin.current;
    if (!node || !ringNode || !pinNode) return;

    const opacity = locatorOpacity(cameraView.position);
    const showing = opacity > INVISIBLE;
    node.visible = showing;
    if (!showing) return;

    elapsed.current += delta;
    const distance = cameraView.distance;
    const breath = reducedMotion
      ? 1
      : 1 +
        CAMERA_LOCATOR.pulseAmount *
          Math.sin((elapsed.current * 2 * Math.PI * 1000) / CAMERA_LOCATOR.pulseMs);

    node.position.set(cameraView.x, 0, cameraView.z);
    const radius = distance * CAMERA_LOCATOR.ringRadius * breath;
    ringNode.scale.setScalar(radius);
    const rise = distance * CAMERA_LOCATOR.pinHeight;
    pinNode.scale.setScalar(rise);
    pinNode.position.y = CAMERA_LOCATOR.pinRise + rise;

    ringNode.material.opacity = opacity;
    pinNode.material.opacity = opacity;
  });

  return (
    <group ref={group} visible={false}>
      {/* A flat ring on the floor, a finger above it so it never z-fights. */}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} renderOrder={2}>
        <ringGeometry args={[1 - CAMERA_LOCATOR.ringThickness, 1, 32]} />
        <meshBasicMaterial
          color={CAMERA_LOCATOR.colour}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* A pin over his head: a cone pointing down at him. */}
      <mesh ref={pin} rotation={[Math.PI, 0, 0]} renderOrder={2}>
        <coneGeometry args={[0.42, 1, 5]} />
        <meshBasicMaterial
          color={CAMERA_LOCATOR.colour}
          transparent
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
