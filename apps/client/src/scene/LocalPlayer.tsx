/**
 * The raccoon this player drives.
 *
 * Movement is predicted here with the same `stepMovement` the server runs, so
 * the stick feels instant while the server stays the authority. The sim is
 * pure, so the prediction and the authoritative result agree given the same
 * input and the same starting state.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { stepMovement, type MoverState, type Obstacles } from '@roomate/sim';
import type { CharacterId } from '@roomate/content';
import type { Outfit } from '@roomate/content';
import { CharacterRig, type Motion } from './CharacterRig.tsx';
import type { InputSource } from '../input/useInput.ts';
import type { AnimHint } from '@roomate/content';

/** Never step the sim with a huge delta after a tab has been in the background. */
const MAX_STEP_SECONDS = 1 / 15;

export interface LocalPlayerProps {
  readonly characterId: CharacterId;
  /**
   * Where the raccoon stands. Read at mount, and again on every change of
   * `arrivals`.
   */
  readonly start: MoverState;
  /**
   * Bumped by whoever placed the player: an arrival through a portal, or the
   * shell putting them down at the start of a session.
   *
   * Without it this component reads `start` exactly once and a raccoon can
   * never arrive anywhere — walk out of the front door and the landing draws
   * behind a raccoon still standing in the flat's hall. Counting arrivals
   * rather than watching `start` is deliberate: the mover's own prediction
   * owns the position frame to frame, and an object identity that changed for
   * any other reason would yank the player back to the doormat mid-walk.
   */
  readonly arrivals?: number;
  readonly obstacles: Obstacles;
  readonly input: InputSource;
  /** Called every frame with the predicted state, for the camera and the network. */
  readonly onMove?: (state: MoverState) => void;
  /**
   * The clip to hold while the player is part way through an interaction.
   * Null when they are free; movement overrides it either way.
   */
  readonly action?: AnimHint | null;
  /** What this raccoon has on, so a bought cap is on its head in the flat. */
  readonly worn?: Outfit | undefined;
}

export function LocalPlayer({
  characterId,
  start,
  arrivals = 0,
  obstacles,
  input,
  onMove,
  action = null,
  worn,
}: LocalPlayerProps): React.JSX.Element {
  const state = useRef<MoverState>(start);
  const motion = useRef<Motion>({
    x: start.x,
    z: start.z,
    facing: start.facing,
    speed: start.speed,
    action: null,
  });
  /** The arrival already honoured, so a re-render does not re-place anyone. */
  const placed = useRef(arrivals);
  const latest = useRef(start);
  latest.current = start;

  useEffect(() => {
    if (placed.current === arrivals) return;
    placed.current = arrivals;
    const at = latest.current;
    // Standing still on arrival, every time: coming out of a lift at the
    // speed you walked into it would read as being shoved out of it.
    state.current = { x: at.x, z: at.z, facing: at.facing, speed: 0 };
    motion.current.x = at.x;
    motion.current.z = at.z;
    motion.current.facing = at.facing;
    motion.current.speed = 0;
    motion.current.action = null;
    onMove?.(state.current);
  }, [arrivals, onMove]);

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

  return <CharacterRig characterId={characterId} motion={motion} worn={worn} />;
}
