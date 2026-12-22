import { useEffect, useState } from 'react';
import type { CharacterId } from '@roomate/content';
import { readPlacement } from '../overlay/placements.ts';

/** Often enough that the key keeps up with him, seldom enough that it never flickers. */
const LOOK_MS = 250;

function inShot(id: CharacterId): boolean {
  const at = readPlacement(`plate-${id}`);
  /* No plate (names can be switched off) says nothing about where he is. */
  if (at === null) return true;
  return (
    !at.hidden && at.x > 0 && at.x < window.innerWidth && at.y > 0 && at.y < window.innerHeight
  );
}

/** Whether a roommate is on the screen, for an offer that only makes sense if he is. */
export function useInShot(id: CharacterId | undefined): boolean {
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    if (id === undefined) return;
    const look = (): void => {
      setSeen(inShot(id));
    };
    look();
    const timer = window.setInterval(look, LOOK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [id]);
  return seen;
}
