/**
 * The raccoon this player drives.
 *
 * Movement is predicted here with the same `stepMovement` the server runs, so
 * the stick feels instant while the server stays the authority. The sim is
 * pure, so the prediction and the authoritative result agree given the same
 * input and the same starting state.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { stepMovement, type MoverState, type Obstacles } from '@roomate/sim';
import type { CharacterId } from '@roomate/content';
import type { Outfit } from '@roomate/content';
import { CharacterRig, type Motion } from './CharacterRig.tsx';
import type { InputSource } from '../input/useInput.ts';
import { perfStats } from '../perf/stats.ts';
import { playerFacing } from './cameraView.ts';
import type { AnimHint } from '@roomate/content';
import type { Gesture, RestFrame } from '@roomate/sim';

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
  /**
   * The cushion, mattress or stool that action puts him on, or null when he
   * does it on his feet. The rig eases him onto it and back off again.
   */
  readonly rest?: RestFrame | null;
  /** The small idle motion the flat has him doing, if any. */
  readonly gesture?: Gesture | null;
  /** What this raccoon has on, so a bought cap is on its head in the flat. */
  readonly worn?: Outfit | undefined;
  /**
   * What he has in his paws, front of the bag first. Passed straight to the
   * rig, which hangs the first one off the hand socket: a thing taken off a
   * shelf is visible until it is eaten, put down or stowed.
   */
  readonly carrying?: readonly string[] | undefined;
}

export function LocalPlayer({
  characterId,
  start,
  arrivals = 0,
  obstacles,
  input,
  onMove,
  action = null,
  rest = null,
  gesture = null,
  worn,
  carrying,
}: LocalPlayerProps): React.JSX.Element {
  const state = useRef<MoverState>(start);
  const motion = useRef<Motion>({
    x: start.x,
    z: start.z,
    facing: start.facing,
    speed: start.speed,
    action: null,
    rest: null,
    gesture: null,
  });
  /**
   * Where the rig drew the body, which is not where his feet are once he is
   * sitting on something. Copied into the debug read-out below so the
   * end-to-end specs can tell a raccoon on the cushion from one on the
   * carpet in front of it.
   */
  const body = useMemo(() => ({ x: start.x, y: 0, z: start.z }), [start.x, start.z]);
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
    motion.current.rest = null;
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
    // The camera reads this when the player has chosen a view that sits
    // behind the shoulder. One write a frame, no re-render.
    playerFacing.radians = next.facing;
    motion.current.action = action;
    motion.current.rest = rest;
    motion.current.gesture = gesture;
    perfStats.bodyX = body.x;
    perfStats.bodyY = body.y;
    perfStats.bodyZ = body.z;
    onMove?.(next);
  });

  return (
    <CharacterRig
      characterId={characterId}
      motion={motion}
      worn={worn}
      carrying={carrying}
      body={body}
    />
  );
}
