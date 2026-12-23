/**
 * One body's clips, ready to be played by name, and the mixer that plays them.
 *
 * The rig turns the mixer itself (`CharacterRig.tsx`), so a frame is always
 * the clip, then what is laid over it, then the seat or the bed he is on. Left
 * to hooks of their own these ran in the order they had been mounted in, and
 * a body whose model came late was last: it undid the leg and the arm just
 * lifted out of the cushion.
 */

import { useEffect, useMemo } from 'react';
import { AnimationMixer, type AnimationAction, type AnimationClip, type Object3D } from 'three';

export type ClipActions = Readonly<Record<string, AnimationAction | null>>;

/** An action is made the first time it is asked for: a raccoon has over a hundred and plays a few. */
export function useClipActions(
  clips: readonly AnimationClip[],
  body: Object3D,
): { readonly mixer: AnimationMixer; readonly actions: ClipActions } {
  const made = useMemo(() => {
    const mixer = new AnimationMixer(body);
    const known = new Map<string, AnimationAction>();
    const actions: Record<string, AnimationAction | null> = {};
    for (const clip of clips) {
      Object.defineProperty(actions, clip.name, {
        enumerable: true,
        configurable: true,
        get: () => {
          const action = known.get(clip.name) ?? mixer.clipAction(clip);
          known.set(clip.name, action);
          return action;
        },
      });
    }
    return { mixer, known, actions };
  }, [clips, body]);
  useEffect(
    () => () => {
      made.known.clear();
      made.mixer.stopAllAction();
      made.mixer.uncacheRoot(body);
    },
    [made, body],
  );
  return made;
}
