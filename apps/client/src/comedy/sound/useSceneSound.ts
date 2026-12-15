/**
 * Plays a scene's sound timeline (`timeline.ts`) as the scene's own clock
 * runs: `useSceneSound(moments, clockSeconds, near)`. The same moments the
 * film tool mixes into the pitch films, so the game and the films sound the
 * same.
 *
 * `near` says how loud a moment is from where the player's ear is (1 beside
 * it, 0 out of earshot), so a story on the street corner is not heard from
 * the far end of the road.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SCENE_HEARING } from '@roomate/content';
import { listenerAt, soundContext } from '../../audio/engine/engine.ts';
import { SoundCursor } from './cursor.ts';
import { playMoment, warmMoments } from './player.ts';
import { panOf, type SoundMoment } from './timeline.ts';

/** Quieter than this and a moment is not worth a voice. */
const AUDIBLE = 0.04;

export function useSceneSound(
  moments: readonly SoundMoment[],
  clockSeconds: () => number,
  near?: () => number,
): void {
  const cursor = useMemo(() => new SoundCursor(moments), [moments]);
  const warmed = useRef<readonly SoundMoment[] | null>(null);
  useFrame(() => {
    const due = cursor.advance(clockSeconds());
    if (warmed.current !== moments && soundContext() !== null) {
      warmMoments(moments);
      warmed.current = moments;
    }
    if (due.length === 0) return;
    const gain = near === undefined ? 1 : near();
    if (gain < AUDIBLE) return;
    for (const moment of due) playMoment(moment, gain, panOf(moment.who));
  });
}

/** How loud a scene standing at (x, z) is from the player's ear: 1 near, 0 out of earshot. */
export function hearingAt(x: number, z: number): number {
  const ear = listenerAt();
  const distance = Math.hypot(ear.x - x, ear.z - z);
  const { fullM, silentM } = SCENE_HEARING;
  return Math.max(0, Math.min(1, (silentM - distance) / (silentM - fullM)));
}
