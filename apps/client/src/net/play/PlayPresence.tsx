/**
 * The part of other people that lives inside the canvas: their raccoons,
 * and this player's own pose going out to them.
 *
 * The pose is this device's own prediction, sent at the network's send rate
 * and only when it changed or a second has passed, so a raccoon standing
 * still costs nothing. Everybody else's raccoon is drawn from the server's
 * copy, interpolated (`RemoteRaccoons`).
 */

import { useEffect, useRef } from 'react';
import { NET } from '@roomate/shared';
import { RemoteRaccoons } from '../RemoteRaccoons.tsx';
import { useNet } from '../NetProvider.tsx';
import { useNetStore } from '../store.ts';
import { TagProjector } from '../../game/TagProjector.tsx';

/** A pose is resent this often even standing still, so a late joiner sees the raccoon. */
const KEEPALIVE_MS = 1000;
/** Smaller moves than this are not worth a message, in metres. */
const STILL_M = 0.02;

export interface PlayPresenceProps {
  readonly motion: {
    readonly current: { x: number; z: number; facing: number; speed: number };
  };
  /**
   * Whether this layer must also run the projector that moves bubbles and
   * rings over heads. The flat already runs one; a second would fight it.
   */
  readonly projector: boolean;
}

function PoseSender({ motion }: Pick<PlayPresenceProps, 'motion'>): null {
  const net = useNet();
  const connected = useNetStore((s) => s.status === 'connected');
  const seq = useRef(0);

  useEffect(() => {
    if (!connected) return undefined;
    let last = { x: Number.NaN, z: Number.NaN, facing: 0, at: 0 };
    const timer = setInterval(() => {
      const { x, z, facing, speed } = motion.current;
      const now = performance.now();
      const moved = Math.hypot(x - last.x, z - last.z) > STILL_M || facing !== last.facing;
      if (!moved && now - last.at < KEEPALIVE_MS) return;
      seq.current += 1;
      net.connection.sendPose({ seq: seq.current, x, z, facing, speed: Math.max(0, speed) });
      last = { x, z, facing, at: now };
    }, 1000 / NET.sendHz);
    return () => clearInterval(timer);
  }, [connected, motion, net]);

  return null;
}

export function PlayPresence({ motion, projector }: PlayPresenceProps): React.JSX.Element {
  return (
    <>
      <PoseSender motion={motion} />
      <RemoteRaccoons />
      {projector ? <TagProjector /> : null}
    </>
  );
}
