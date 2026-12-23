/**
 * The player's own raccoon, with the server watching.
 *
 * Prediction is the same `stepMovement` the server runs, so the stick feels
 * instant. Ten times a second the input that produced the last frames is sent
 * with a sequence number, and every patch from the server is reconciled by
 * replaying whatever it has not acknowledged yet. Nothing teleports: a small
 * difference is eased away, and only a hopeless one is snapped.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { stepMovement, type MoverState, type Obstacles } from '@roomate/sim';
import { NET, type CharacterId } from '@roomate/shared';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import type { InputSource } from '../input/useInput.ts';
import { useNet } from './NetProvider.tsx';
import { correct, pruneAcknowledged, replay } from './reconcile.ts';

const MAX_STEP_SECONDS = 1 / 15;
const SEND_INTERVAL = 1 / NET.sendHz;

export interface NetworkedPlayerProps {
  readonly characterId: CharacterId;
  readonly start: MoverState;
  readonly obstacles: Obstacles;
  readonly input: InputSource;
  readonly onMove?: (state: MoverState) => void;
}

export function NetworkedPlayer({
  characterId,
  start,
  obstacles,
  input,
  onMove,
}: NetworkedPlayerProps): React.JSX.Element {
  const net = useNet();
  const state = useRef<MoverState>(start);
  const motion = useRef<Motion>({ ...start, action: null });
  const sinceSend = useRef(0);
  const seq = useRef(0);
  const spawned = useRef(false);

  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_STEP_SECONDS);
    const intent = input.read(dt);

    // Predict first, so the thumb never waits for the network.
    let next = stepMovement(state.current, intent, dt, obstacles);

    sinceSend.current += dt;
    if (sinceSend.current >= SEND_INTERVAL) {
      const sent = sinceSend.current;
      sinceSend.current = 0;
      seq.current += 1;
      net.pending.current.push({
        seq: seq.current,
        x: intent.x,
        z: intent.z,
        run: intent.run,
        dt: sent,
      });
      net.connection.sendMove({ seq: seq.current, x: intent.x, z: intent.z, run: intent.run });
    }

    const authoritative = net.authoritative.current;
    if (authoritative.known) {
      if (!spawned.current) {
        // The server chose the spawn point; take it whole rather than walking
        // there from a guess.
        spawned.current = true;
        next = { x: authoritative.x, z: authoritative.z, facing: authoritative.facing, speed: 0 };
        net.pending.current = [];
      } else {
        net.pending.current = pruneAcknowledged(net.pending.current, authoritative.seq);
        const target = replay(
          {
            x: authoritative.x,
            z: authoritative.z,
            facing: next.facing,
            speed: authoritative.speed,
          },
          net.pending.current,
          obstacles,
        );
        next = correct(next, target, dt).state;
      }
    }

    state.current = next;
    motion.current.x = next.x;
    motion.current.z = next.z;
    motion.current.facing = next.facing;
    motion.current.speed = next.speed;
    onMove?.(next);
  });

  return <CharacterRig characterId={characterId} motion={motion} />;
}
