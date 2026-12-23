/**
 * The one gold key in a public room: Sit, Look or Read, for the nearest
 * thing he could walk to. It stands over Go in the thumb's column, and over
 * the lift when that is there, and steps aside for a counter's own pill.
 */

import { useEffect, useMemo, useState } from 'react';
import { HOLDS, type InteriorDef } from '@roomate/content';
import { nearestThing, roomThings, type Obstacles, type RoomThing } from '@roomate/sim';
import { Armchair, BookOpen, Eye } from '../../ui/icons/index.ts';
import { tap } from '../../ui/index.ts';
import type { MotionRef } from '../../scene/CharacterRig.tsx';
import { useNet } from '../../net/NetProvider.tsx';
import { seatDesk } from '../../net/seatDesk.ts';
import { useNetStore } from '../../net/store.ts';
import { useToasts } from '../../state/toasts.ts';
import { characterSpots } from '../presence/characterSpots.ts';
import { usePrompts } from '../venue/promptsUp.ts';
import { forgetRoom, keepSeat, leaveRoomThing, useRoomKey, goTo } from './roomThing.ts';
import styles from './roomKey.module.css';

/** How often the nearest thing is looked for, in milliseconds. */
const POLL_MS = 125;
/** Somebody this near a seat is in it, in metres. */
const IN_SEAT_M = 0.45;

const FACES = {
  sit: { word: 'Sit', Icon: Armchair },
  look: { word: 'Look', Icon: Eye },
  read: { word: 'Read', Icon: BookOpen },
} as const;

/** The seat is somebody's: another player's by the server's word, or a regular's by sitting in it. */
function isTaken({ does, object, seat, at }: RoomThing): boolean {
  if (does !== 'sit') return false;
  const { holds, selfId } = useNetStore.getState();
  if (holds?.some((h) => h.objectId === object.id && h.seat === seat && h.by !== selfId))
    return true;
  return characterSpots().some((one) => Math.hypot(one.x - at.x, one.z - at.z) < IN_SEAT_M);
}

export function RoomKey({
  room,
  obstacles,
  at,
  overLift,
  enabled,
}: {
  readonly room: InteriorDef;
  readonly obstacles: Obstacles;
  readonly at: MotionRef;
  /** The lift's pill is up: this one stands over it. */
  readonly overLift: boolean;
  readonly enabled: boolean;
}): React.JSX.Element | null {
  const net = useNet();
  const online = useNetStore((s) => s.status === 'connected');
  const served = useNetStore((s) => s.holds !== null);
  const asked = usePrompts((s) => s.up > 0);
  const busy = useRoomKey((s) => s.busy);
  const seated = useRoomKey((s) => s.rest !== null);
  const refused = useRoomKey((s) => s.refused);
  const pushToast = useToasts((s) => s.push);
  const [near, setNear] = useState<RoomThing | null>(null);
  const things = useMemo(() => roomThings(room, obstacles), [room, obstacles]);

  useEffect(() => {
    const look = (): void => {
      setNear(nearestThing(things, at.current, isTaken));
    };
    look();
    const timer = window.setInterval(look, POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [things, at]);

  useEffect(() => {
    seatDesk.whenEnded(leaveRoomThing);
    return () => {
      seatDesk.whenEnded(null);
      forgetRoom();
    };
  }, [room]);

  useEffect(() => {
    if (!seated || !online) return undefined;
    const line = served ? net.connection : 'none';
    void keepSeat(line);
    const timer = window.setInterval(() => {
      void keepSeat(line);
    }, HOLDS.renewSeconds * 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [seated, online, served, net]);

  useEffect(() => {
    if (refused !== null) pushToast(refused.text, 'info');
  }, [refused, pushToast]);

  if (!enabled || asked || busy || seated || near === null) return null;
  const { word, Icon } = FACES[near.does];
  return (
    <div className={styles.place} data-over-lift={overLift ? '' : undefined}>
      <button
        type="button"
        className={styles.key}
        data-testid="room-key"
        data-thing={near.id}
        data-does={near.does}
        onClick={() => {
          tap();
          const line = !online ? null : served ? net.connection : 'none';
          void goTo(near, { room, obstacles, line }, at);
        }}
      >
        <Icon size={20} strokeWidth={2.6} aria-hidden />
        <span>{word}</span>
      </button>
    </div>
  );
}
