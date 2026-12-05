/**
 * The HUD pieces that belong over a point in the room: an action tag on each
 * interactable in reach, and the mark over your own raccoon when you emote.
 *
 * It is DOM, so it uses the same components and tokens as the rest of the
 * HUD. `TagProjector`, inside the canvas, is what keeps each one over its
 * object.
 */

import { useCallback } from 'react';
import { FLAT_3B } from '@roomate/content';
import { tagAnchor } from '@roomate/sim';
import { Hand } from 'lucide-react';
import { ActionTag } from '../hud/ActionTag.tsx';
import { EMOTE_ICON } from '../hud/EmoteButton.tsx';
import { clearAnchor, setAnchor, type WorldPoint } from './anchors.ts';
import { useGameStore } from './store.ts';
import type { GameApi } from './types.ts';
import styles from '../hud/hud.module.css';

/** How many tags can hang at once before the room reads as cluttered. */
const MAX_TAGS = 3;
/** How far above the raccoon's feet its emote mark floats, in metres. */
const EMOTE_HEIGHT = 1.9;

export interface WorldTagLayerProps {
  readonly game: GameApi;
  /** The local raccoon's live position, written every frame by the scene. */
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

export function WorldTagLayer({ game, focusRef }: WorldTagLayerProps): React.JSX.Element {
  const nearby = useGameStore((s) => s.nearby);
  const emote = useGameStore((s) => s.emote);
  const EmoteIcon = emote ? EMOTE_ICON[emote.mark] : null;

  const anchor = useCallback(
    (id: string, point: () => WorldPoint) => (element: HTMLDivElement | null) => {
      if (element) setAnchor(id, element, point);
      else clearAnchor(id);
    },
    [],
  );

  return (
    <div className={styles.worldLayer} data-testid="world-tags">
      {nearby.slice(0, MAX_TAGS).map((target) => {
        const object = FLAT_3B.objects.find((o) => o.id === target.objectId);
        const first = target.interactions[0];
        if (!object || !first) return null;
        const point = tagAnchor(object);
        return (
          <div
            key={target.objectId}
            className={styles.worldAnchor}
            ref={anchor(target.objectId, () => point)}
          >
            <ActionTag
              label={first.tag}
              icon={<Hand size={14} aria-hidden />}
              onSelect={() => {
                game.interact(target.objectId, first.verb);
              }}
              testId={`tag-${target.objectId}`}
            />
          </div>
        );
      })}

      {EmoteIcon ? (
        <div
          className={styles.worldAnchor}
          ref={anchor('emote', () => [focusRef.current[0], EMOTE_HEIGHT, focusRef.current[2]])}
        >
          <ActionTag label="" icon={<EmoteIcon size={18} aria-hidden />} testId="emote-mark" />
        </div>
      ) : null}
    </div>
  );
}
