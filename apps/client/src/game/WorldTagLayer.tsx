/**
 * The HUD pieces that belong over a point in the room: an action tag on each
 * interactable in reach.
 *
 * The mark over your own raccoon when you emote used to be drawn here, in the
 * same `ActionTag` chrome as "the sink is in reach". A feeling and an
 * affordance looked identical, which is exactly the thing the founder's
 * experience references are precise about, so it moved to
 * `hud/ReactionLayer.tsx` and is drawn as a reaction.
 *
 * It is DOM, so it uses the same components and tokens as the rest of the
 * HUD. `TagProjector`, inside the canvas, is what keeps each one over its
 * object.
 */

import { useCallback } from 'react';
import { FLAT_3B, WORLD_TAGS } from '@roomate/content';
import { tagAnchor } from '@roomate/sim';
import { Hand } from '../ui/icons/index.ts';
import { ActionTag, cx, useIsWide } from '../ui/index.ts';
import { clearAnchor, setAnchor, type WorldPoint } from './anchors.ts';
import { playArea, underControl } from '../overlay/holdInside.ts';
import { useGameStore } from './store.ts';
import type { GameApi } from './types.ts';
import styles from '../hud/hud.module.css';
import own from './worldTags.module.css';

const { maxPips: MAX_PIPS } = WORLD_TAGS;

export interface WorldTagLayerProps {
  readonly game: GameApi;
}

export function WorldTagLayer({ game }: WorldTagLayerProps): React.JSX.Element {
  const nearby = useGameStore((s) => s.nearby);
  const wide = useIsWide();
  const limit = wide ? MAX_PIPS.wide : MAX_PIPS.narrow;

  const anchor = useCallback(
    (id: string, point: () => WorldPoint) => (element: HTMLDivElement | null) => {
      /* A pip fades out with the camera, so past the room stop it is placed
         but reserves no room: see `fadesWithMarks` in `anchors.ts`. */
      if (element) {
        setAnchor(id, element, point, {
          fadesWithMarks: true,
          /* A thumb on the stick must not find a pip under it. */
          afterPlace: (x, y) => {
            const size = { width: element.offsetWidth, height: element.offsetHeight };
            if (underControl(x, y, size, playArea().controls)) element.style.visibility = 'hidden';
          },
        });
      } else clearAnchor(id);
    },
    [],
  );

  return (
    <div className={styles.worldLayer} data-testid="world-tags" data-world-rest="">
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
    </div>
  );
}
