/**
 * The coast, heard: the waves on the beach as an area along the waterline,
 * the water lapping at the quay and under the pier, the moored hulls and
 * their lines creaking over the pontoons, halyards ticking on the masts,
 * gulls over the harbour by day, and the ferry's horn from wherever the
 * ferry is. The engine does the distance, the voices and the fades
 * (`registerEmitter`); this only says where each is, and turns the gulls
 * down at night and in rain. Controls make no sound: nothing here answers
 * a press.
 */

import { useEffect } from 'react';
import { BEACH_SOUND_BOXES, HARBOUR_SOUND } from '@roomate/content';
import { registerEmitter } from '../../../audio/engine/engine.ts';

interface HarbourSoundProps {
  /** 0 by day to 1 at night. */
  readonly night: number;
  /** 0 dry to 1 in rain. */
  readonly wet: number;
  /** Where the ferry is now, world metres; read by the engine five times a second. */
  readonly ferryRef: { readonly current: { readonly x: number; readonly z: number } };
}

export function HarbourSound({ night, wet, ferryRef }: HarbourSoundProps): null {
  useEffect(() => {
    const S = BEACH_SOUND_BOXES;
    const handles = [
      registerEmitter({ sound: 'toneWaves', box: S.surf, height: 0.4, loop: true }),
      registerEmitter({ sound: 'toneLapping', box: S.quay, height: 0, loop: true }),
      registerEmitter({ sound: 'toneLapping', box: S.pier, height: 0, loop: true, gain: 0.7 }),
      registerEmitter({
        sound: 'hullCreak',
        box: S.marina,
        height: HARBOUR_SOUND.creakHeight,
        loop: true,
      }),
      registerEmitter({
        sound: 'halyardTick',
        box: S.marina,
        height: 8,
        pulse: { first: 1.5, every: HARBOUR_SOUND.halyardEvery },
      }),
      registerEmitter({
        sound: 'ferryHorn',
        at: () => ({ x: ferryRef.current.x, y: 6, z: ferryRef.current.z }),
        cls: 'huge',
        pulse: { first: 12, every: HARBOUR_SOUND.hornEvery },
      }),
    ];
    return () => handles.forEach((h) => h.dispose());
  }, [ferryRef]);

  useEffect(() => {
    const gulls = registerEmitter({
      sound: 'gulls',
      box: BEACH_SOUND_BOXES.marina,
      height: 14,
      pulse: { first: 4, every: HARBOUR_SOUND.gullsEvery },
      gain: Math.max(0, 1 - night * 1.2) * (1 - wet * 0.7),
    });
    return () => gulls.dispose();
  }, [night, wet]);

  return null;
}
