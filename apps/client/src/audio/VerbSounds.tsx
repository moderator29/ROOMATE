/**
 * The flat's objects answering the raccoon, from where the objects are.
 *
 * `ActionFeedback` says *something happened* with a buzz. This says *what*
 * happened in the object's own voice — the drawer is wood, the tap is
 * water, the kettle keeps boiling for as long as he stands at it — and it
 * says it from the object: the kettle is an emitter at the kettle, so
 * walking away from it while it boils leaves it behind in the room.
 *
 * It watches the running action rather than the action event, because the
 * event carries only its kind: by the time a `finish` arrives the verb has
 * already been cleared, and the sound of letting go of a thing depends on
 * which thing it was. So it remembers the verb it heard start, and plays
 * that verb's ending when the action goes away.
 *
 * Runs outside the canvas and holds no React state beyond the verb in
 * flight: a kettle must not re-render the flat.
 */

import { useEffect, useRef } from 'react';
import { useGameStore } from '../game/store.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { playSound } from './bus.ts';
import { playAt, registerEmitter, type EmitterHandle } from './engine/engine.ts';
import type { Vec3 } from './engine/rules.ts';
import { objectPoint } from './objectPoint.ts';
import { soundForVerb, type VerbVoice } from './verbVoice.ts';
import type { SoundId } from './sounds.ts';

/** A one-shot at the object, or under the raccoon when the object has no place. */
function playFrom(sound: SoundId, at: Vec3 | null): void {
  if (at === null || !playAt(sound, at, { cls: 'small' })) playSound(sound);
}

export function VerbSounds(): null {
  const action = useGameStore((state) => state.action);
  const verb = action?.verb ?? null;
  const objectId = action?.objectId ?? null;
  const running = useRef<{
    readonly verb: string;
    readonly voice: VerbVoice;
    readonly at: Vec3 | null;
    readonly loop: EmitterHandle | null;
  } | null>(null);

  useEffect(() => {
    const before = running.current;
    if (before !== null && before.verb === verb) return;

    // Whatever was running has ended, or been replaced by another verb.
    if (before !== null) {
      if (before.voice.finish !== undefined) playFrom(before.voice.finish, before.at);
      before.loop?.dispose();
      running.current = null;
    }

    if (verb === null) return;
    const voice = soundForVerb(verb);
    if (voice === undefined) return;
    const at = objectId === null ? null : objectPoint(usePlace.getState().place, objectId);
    playFrom(voice.start, at);
    const loop =
      voice.loop === undefined || at === null
        ? null
        : registerEmitter({ sound: voice.loop, at: () => at, cls: 'small', loop: true });
    running.current = { verb, voice, at, loop };
  }, [verb, objectId]);

  // Leaving the flat mid-chore must not leave the shower running.
  useEffect(
    () => () => {
      running.current?.loop?.dispose();
      running.current = null;
    },
    [],
  );

  return null;
}
