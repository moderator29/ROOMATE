/**
 * The catch cam (`docs/design/COMEDY.md` §4): at the catch the picture
 * punches in on the culprit's face for about a second, two bars close in,
 * a sting plays, then it pulls back to show the room.
 *
 * Done on the screen rather than by moving the camera: the scene's canvas
 * is scaled about the face's point, which the projector already publishes
 * for every world-anchored mark. The camera stays the camera rig's, the
 * world keeps running under it, and a clip can draw the same frame
 * (`clip/recordClip.ts` reads the canvas's live transform).
 */

import { useEffect, useRef } from 'react';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { useGameStore } from '../game/store.ts';
import { readPlacement } from '../overlay/placements.ts';
import { prefersReducedMotion } from '../ui/index.ts';
import { isSelf } from './names.ts';
import { useComedyView } from './useComedyView.ts';
import styles from './comedy.module.css';

/** How far in the picture goes. */
export const CATCH_ZOOM = 1.9;

/** Head height above a raccoon's feet, in metres: where the face is. */
const FACE_HEIGHT = 1.45;

/**
 * Where the player's own face is on screen, as a share of it. The camera
 * follows him, so he stands at the middle of the frame, his face a little
 * above it.
 */
const SELF_FACE = { x: 0.5, y: 0.44 } as const;

const ANCHOR = 'comedy-catch';

/** The scene's canvas: the only canvas inside the play screen. */
export function sceneCanvas(): HTMLCanvasElement | null {
  return document.querySelector<HTMLCanvasElement>('[data-testid="play-screen"] canvas');
}

export function CatchCam(): React.JSX.Element | null {
  const actorId = useComedyView((s) => s.catchCam);
  const marker = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (actorId === null) return;
    const canvas = sceneCanvas();
    const element = marker.current;
    if (canvas === null || element === null) return;
    const root = document.documentElement;
    root.dataset['comedy'] = 'catch';

    const own = isSelf(actorId);
    if (!own) {
      setAnchor(ANCHOR, element, () => {
        const agent = useGameStore.getState().agents.find((a) => a.id === actorId);
        return [agent?.x ?? 0, FACE_HEIGHT, agent?.z ?? 0];
      });
    }

    let frame = 0;
    const box = canvas.getBoundingClientRect();
    const punch = (x: number, y: number): void => {
      canvas.style.transformOrigin = `${String(x - box.left)}px ${String(y - box.top)}px`;
      canvas.style.transition = prefersReducedMotion()
        ? 'none'
        : /* The catch is a comedy beat: it snaps in on the chaos curve. */
          'transform 180ms var(--ease-chaos)';
      canvas.style.transform = `scale(${String(CATCH_ZOOM)})`;
    };

    if (own) {
      punch(box.left + box.width * SELF_FACE.x, box.top + box.height * SELF_FACE.y);
    } else {
      /* The projector publishes the face's point on its next frame. */
      const wait = (): void => {
        const placed = readPlacement(ANCHOR);
        if (placed !== null && !placed.hidden) {
          punch(placed.x, placed.y);
          return;
        }
        frame = requestAnimationFrame(wait);
      };
      frame = requestAnimationFrame(wait);
    }

    return () => {
      cancelAnimationFrame(frame);
      clearAnchor(ANCHOR);
      delete root.dataset['comedy'];
      canvas.style.transition = prefersReducedMotion()
        ? 'none'
        : /* And the calm comes back on the smooth one. */
          'transform var(--motion-smooth) var(--ease-smooth)';
      canvas.style.transform = '';
    };
  }, [actorId]);

  return (
    <>
      <span ref={marker} aria-hidden style={{ position: 'fixed', width: 0, height: 0 }} />
      {actorId === null ? null : <div className={styles.bars} data-testid="comedy-catch" />}
    </>
  );
}
