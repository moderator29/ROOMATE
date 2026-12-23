/**
 * The room you are standing in, fading in as you cross the threshold and
 * fading out again a moment later. It is how a flat with no loading screens
 * still tells you where you are.
 */

import { useEffect, useState } from 'react';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

/** Real milliseconds the name stays up. Matches the roomIn keyframes. */
const SHOW_MS = 2200;

export function RoomTitle(): React.JSX.Element | null {
  const roomName = useGameStore((s) => s.roomName);
  const [shown, setShown] = useState<string | null>(roomName);

  useEffect(() => {
    /* Out of every room: the last name goes too, or it would stay for good. */
    setShown(roomName);
    if (roomName === null) return;
    const timer = window.setTimeout(() => {
      setShown(null);
    }, SHOW_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [roomName]);

  if (shown === null) return null;
  return (
    <div className={styles.roomTitle} key={shown} data-testid="room-title">
      {shown}
    </div>
  );
}
