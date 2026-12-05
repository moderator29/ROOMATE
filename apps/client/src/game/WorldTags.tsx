/**
 * The pieces of the HUD that live in the world rather than on the glass:
 * the action tags hanging over interactables, and the mark over your own
 * raccoon when you emote.
 *
 * They are DOM, drawn through drei's `Html`, so they use the same tokens and
 * the same components as the rest of the HUD instead of a second set of
 * styles in 3D.
 */

import { Html } from '@react-three/drei';
import { FLAT_3B, VERB_LABEL } from '@roomate/content';
import { tagAnchor } from '@roomate/sim';
import { Hand } from 'lucide-react';
import { ActionTag } from '../hud/ActionTag.tsx';
import { EMOTE_ICON } from '../hud/EmoteButton.tsx';
import { useGameStore } from './store.ts';
import type { GameApi } from './types.ts';

/** How many tags can hang at once before the room reads as cluttered. */
const MAX_TAGS = 3;

export interface WorldTagsProps {
  readonly game: GameApi;
  /** The local raccoon's live position, read each frame by the renderer. */
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

export function WorldTags({ game, focusRef }: WorldTagsProps): React.JSX.Element {
  const nearby = useGameStore((s) => s.nearby);
  const emote = useGameStore((s) => s.emote);
  const EmoteIcon = emote ? EMOTE_ICON[emote.mark] : null;

  return (
    <>
      {nearby.slice(0, MAX_TAGS).map((target) => {
        const object = FLAT_3B.objects.find((o) => o.id === target.objectId);
        const verb = target.interactions[0]?.verb;
        if (!object || verb === undefined) return null;
        const [x, y, z] = tagAnchor(object);
        return (
          <Html key={target.objectId} position={[x, y, z]} center zIndexRange={[20, 0]}>
            <ActionTag
              label={VERB_LABEL[verb]}
              icon={<Hand size={14} aria-hidden />}
              onSelect={() => {
                game.interact(target.objectId, verb);
              }}
              testId={`tag-${target.objectId}`}
            />
          </Html>
        );
      })}

      {EmoteIcon ? (
        <Html
          position={[focusRef.current[0], 1.9, focusRef.current[2]]}
          center
          zIndexRange={[20, 0]}
        >
          <ActionTag label="" icon={<EmoteIcon size={18} aria-hidden />} testId="emote-mark" />
        </Html>
      ) : null}
    </>
  );
}
