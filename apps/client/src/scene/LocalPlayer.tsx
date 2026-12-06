/**
 * The raccoon this player drives.
 *
 * Movement is predicted here with the same `stepMovement` the server runs, so
 * the stick feels instant while the server stays the authority. The sim is
 * pure, so the prediction and the authoritative result agree given the same
 * input and the same starting state.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { stepMovement, type MoverState, type Obstacles } from '@roomate/sim';
import type { CharacterId } from '@roomate/content';
import { CharacterRig, type Motion } from './CharacterRig.tsx';
import type { InputSource } from '../input/useInput.ts';
import type { AnimHint } from '@roomate/content';

/** Never step the sim with a huge delta after a tab has been in the background. */
const MAX_STEP_SECONDS = 1 / 15;

export interface LocalPlayerProps {
  readonly characterId: CharacterId;
  readonly start: MoverState;
  readonly obstacles: Obstacles;
  readonly input: InputSource;
  /** Called every frame with the predicted state, for the camera and the network. */
  readonly onMove?: (state: MoverState) => void;
  /**
   * The clip to hold while the player is part way through an interaction.
   * Null when they are free; movement overrides it either way.
   */
  readonly action?: AnimHint | null;
}

export function LocalPlayer({
  characterId,
  start,
  obstacles,
  input,
  onMove,
  action = null,
}: LocalPlayerProps): React.JSX.Element {
  const state = useRef<MoverState>(start);
  const motion = useRef<Motion>({
    x: start.x,
    z: start.z,
    facing: start.facing,
    speed: start.speed,
    action: null,
  });

  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_STEP_SECONDS);
    const next = stepMovement(state.current, input.read(), dt, obstacles);
    state.current = next;
    motion.current.x = next.x;
    motion.current.z = next.z;
    motion.current.facing = next.facing;
    motion.current.speed = next.speed;
    motion.current.action = action;
    onMove?.(next);
  });

  return <CharacterRig characterId={characterId} motion={motion} />;
}
