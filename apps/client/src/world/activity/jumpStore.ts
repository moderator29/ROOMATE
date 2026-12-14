/**
 * The jump in progress, shared between the experience on screen and the desk
 * card. The jump itself is the sim's pure phase machine
 * (`sim/activity/parachute.ts`); this only holds the live state and the
 * player's held steer, and is cleared when the jump is collected.
 */

import { create } from 'zustand';
import { createJump, type JumpKind, type JumpState, type RngState } from '@roomate/sim';

export interface JumpStore {
  readonly jump: JumpState | null;
  /** The session the jump belongs to, by its request id. */
  readonly requestId: string | null;
  readonly start: (kind: JumpKind, requestId: string, rng: RngState) => void;
  readonly set: (jump: JumpState) => void;
  readonly clear: () => void;
}

export const useJump = create<JumpStore>((setState) => ({
  jump: null,
  requestId: null,
  start: (kind, requestId, rng) => {
    setState({ jump: createJump(kind, rng).state, requestId });
  },
  set: (jump) => {
    setState({ jump });
  },
  clear: () => {
    setState({ jump: null, requestId: null });
  },
}));
