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
import { ActionTag, cx, useIsWide } from '../ui/index.ts';
import { EMOTE_ICON } from '../hud/EmoteButton.tsx';
import { clearAnchor, setAnchor, type WorldPoint } from './anchors.ts';
import { useGameStore } from './store.ts';
import type { GameApi } from './types.ts';
import styles from '../hud/hud.module.css';
import own from './worldTags.module.css';

/**
 * How many tags can hang at once before the room reads as cluttered.
 *
 * Only the nearest carries its label; the rest shrink to their icon, so the
 * count is how many objects the room admits to, not how many labels it
 * shows. A phone has about a third of the width to spend on this.
 */
const MAX_TAGS = { narrow: 3, wide: 5 } as const;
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
  const wide = useIsWide();
  const limit = wide ? MAX_TAGS.wide : MAX_TAGS.narrow;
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
      {nearby.slice(0, limit).map((target, index) => {
        const object = FLAT_3B.objects.find((o) => o.id === target.objectId);
        const first = target.interactions[0];
        if (!object || !first) return null;
        /*
         * `nearby` arrives sorted by distance, so the first entry is the one
         * the action button is aimed at — which is exactly why it does not
         * get words. The button in the thumb corner already reads "Water
         * Plant, the plant"; putting the same two words on a pill over the
         * plant said it twice on a 390-wide screen, and the long pill was
         * also the one that had to slide to stay on screen, which pulled its
         * tail off the plant and onto the wall behind it. It is a gold pip
         * instead: the room marks which object the button means, and the
         * button does the talking.
         */
        const primary = index === 0;
        const point = tagAnchor(object);
        return (
          <div
            key={target.objectId}
            className={cx(styles.worldAnchor, primary ? own.primary : own.secondary)}
            ref={anchor(target.objectId, () => point)}
          >
            <ActionTag
              label=""
              icon={<Hand size={14} aria-hidden />}
              name={first.tag}
              onClick={() => {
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
