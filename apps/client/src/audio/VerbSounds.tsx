/**
 * The flat's objects answering the raccoon.
 *
 * `ActionFeedback` already says *something happened* in the interface's own
 * voice — a click, a chime, a buzz. This says *what* happened in the
 * object's voice: the drawer is wood, the tap is water, the kettle keeps
 * boiling for as long as he stands at it.
 *
 * It watches the running action rather than the action event, because the
 * event carries only its kind: by the time a `finish` arrives the verb has
 * already been cleared, and the sound of letting go of a thing depends on
 * which thing it was. So it remembers the verb it heard start, and plays
 * that verb's ending when the action goes away.
 *
 * Draws nothing, holds no React state of its own beyond the verb in flight,
 * and runs outside the canvas: a kettle must not re-render the flat.
 */

import { useEffect, useRef } from 'react';
import { useGameStore } from '../game/store.ts';
import { fadeSoundGain, loopSound, playSound } from './bus.ts';
import { soundForVerb, type VerbVoice } from './verbVoice.ts';

export function VerbSounds(): null {
  const action = useGameStore((state) => state.action);
  const verb = action?.verb ?? null;
  const running = useRef<{ readonly verb: string; readonly voice: VerbVoice } | null>(null);

  useEffect(() => {
    const before = running.current;
    if (before !== null && before.verb === verb) return;

    // Whatever was running has ended, or been replaced by another verb.
    if (before !== null) {
      if (before.voice.finish !== undefined) playSound(before.voice.finish);
      if (before.voice.loop !== undefined) fadeSoundGain(before.voice.loop, 0);
      running.current = null;
    }

    if (verb === null) return;
    const voice = soundForVerb(verb);
    if (voice === undefined) return;
    running.current = { verb, voice };
    playSound(voice.start);
    if (voice.loop !== undefined) {
      loopSound(voice.loop);
      fadeSoundGain(voice.loop, 1);
    }
  }, [verb]);

  // Leaving the flat mid-chore must not leave the shower running.
  useEffect(() => {
    return () => {
      const last = running.current;
      if (last?.voice.loop !== undefined) fadeSoundGain(last.voice.loop, 0, 120);
      running.current = null;
    };
  }, []);

  return null;
}
