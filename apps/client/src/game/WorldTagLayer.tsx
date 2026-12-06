/**
 * The HUD pieces that belong over a point in the room: an action tag on each
 * interactable in reach, and the mark over your own raccoon when you emote.
 *
 * It is DOM, so it uses the same components and tokens as the rest of the
 * HUD. `TagProjector`, inside the canvas, is what keeps each one over its
 * object.
 */

import { useCallback } from 'react';
import { EMOTE_COPY, FLAT_3B, t, WORLD_TAGS } from '@roomate/content';
import { tagAnchor } from '@roomate/sim';
import { Hand } from 'lucide-react';
import { ActionTag, cx, useIsWide } from '../ui/index.ts';
import { EMOTE_ICON } from '../hud/EmoteButton.tsx';
import { clearAnchor, setAnchor, type WorldPoint } from './anchors.ts';
import { useGameStore } from './store.ts';
import type { GameApi } from './types.ts';
import styles from '../hud/hud.module.css';
import own from './worldTags.module.css';

const { maxPips: MAX_PIPS, emoteHeight: EMOTE_HEIGHT } = WORLD_TAGS;

export interface WorldTagLayerProps {
  readonly game: GameApi;
  /** The local raccoon's live position, written every frame by the scene. */
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

export function WorldTagLayer({ game, focusRef }: WorldTagLayerProps): React.JSX.Element {
  const nearby = useGameStore((s) => s.nearby);
  const emote = useGameStore((s) => s.emote);
  const wide = useIsWide();
  const limit = wide ? MAX_PIPS.wide : MAX_PIPS.narrow;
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
      {/*
        `nearby` arrives sorted by distance, so the first entry is the one
        the action button is aimed at — and it is the one entry this layer
        does *not* draw. That object already has two marks on it: the ring
        `FocusRing` lays on the floor around it, and the gold button in the
        thumb corner that names both the verb and the object. A third mark
        over its head said the same thing a third time, and because the
        nearest object is usually the floor the raccoon is standing on, that
        third mark landed on his face. At 360 and 820 wide the gold pip for
        "the rug" sat squarely over The Boss's head — the one character on
        screen, covered by a tag for the floor under him.

        So these pips are what *else* is in reach. They sit back rather than
        shrink, because 44px is the floor §6 sets for anything a thumb has
        to hit.
      */}
      {nearby.slice(1, limit + 1).map((target) => {
        const object = FLAT_3B.objects.find((o) => o.id === target.objectId);
        const first = target.interactions[0];
        if (!object || !first) return null;
        const point = tagAnchor(object);
        return (
          <div
            key={target.objectId}
            className={cx(styles.worldAnchor, own.pip)}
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

      {emote && EmoteIcon ? (
        <div
          className={styles.worldAnchor}
          ref={anchor('emote', () => [focusRef.current[0], EMOTE_HEIGHT, focusRef.current[2]])}
        >
          <ActionTag
            label=""
            icon={<EmoteIcon size={18} aria-hidden />}
            name={t(EMOTE_COPY[emote.mark])}
            testId="emote-mark"
          />
        </div>
      ) : null}
    </div>
  );
}
