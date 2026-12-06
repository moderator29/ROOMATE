/**
 * Who that raccoon is, and what he is doing.
 *
 * The three roommates are drawn in the flat now, and without a plate over
 * each one they are three identical silhouettes crossing a room. The plate
 * carries the name and the current goal — "Tidying", "Working", "Asleep" —
 * which is the difference between a diorama and three lives.
 *
 * It is DOM, not a sprite, so it uses the same tokens as the rest of the
 * HUD. The canvas-side `TagProjector` moves each plate over its raccoon
 * every frame; this component only registers where each one belongs.
 *
 * Proximity: a plate that is far from the camera's aim — which is to say
 * far from your own raccoon, because the camera follows him — shrinks to
 * its name alone and dims. Walk up to somebody and his plate opens. That
 * keeps three labels from papering a 360px room while still telling you who
 * everyone is.
 */

import { useCallback, useEffect, useRef } from 'react';
import { CHARACTERS, type CharacterId } from '@roomate/content';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { useGameStore } from '../game/store.ts';
import { cx } from '../ui/cx.ts';
import { vars } from '../ui/index.ts';
import styles from './hud.module.css';

/** How far above a raccoon's feet his plate floats, in metres. */
const PLATE_HEIGHT = 1.75;

/**
 * Where "near" and "far" are, as a fraction of the shorter side of the
 * screen, measured from the camera's aim. Between the two the plate fades.
 */
const NEAR = 0.3;
const FAR = 0.8;

/**
 * The two corners the thumbs own: the stick bottom left, the action cluster
 * bottom right. A plate that drifts over one of them drops almost out of
 * sight rather than sitting under a thumb that cannot move it.
 */
const THUMB_W = 170;
const THUMB_H = 200;

/** How far a plate may slide to stay on screen, and how close to the edge. */
const SHIFT_MAX = 80;
const MARGIN = 8;

function clampTo(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Pulls the two numbers out of the transform the projector wrote. */
const TRANSLATE = /translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px/;

export function Nameplates(): React.JSX.Element | null {
  const ids = useGameStore((s) => s.agents.map((a) => a.id).join(','));
  const roommates = useGameStore((s) => s.roommates);
  // Whoever is mid-sentence: his bubble hangs where his plate would, and two
  // labels over one head is one too many.
  const talking = useGameStore((s) => s.bubbles.map((b) => b.actorId).join(','));
  const plates = useRef(new Map<CharacterId, HTMLDivElement>());

  const anchor = useCallback(
    (id: CharacterId) => (element: HTMLDivElement | null) => {
      if (element) {
        plates.current.set(id, element);
        setAnchor(`plate-${id}`, element, () => {
          const agent = useGameStore.getState().agents.find((a) => a.id === id);
          return [agent?.x ?? 0, PLATE_HEIGHT, agent?.z ?? 0];
        });
      } else {
        plates.current.delete(id);
        clearAnchor(`plate-${id}`);
      }
    },
    [],
  );

  /*
   * The fade runs on its own frame loop rather than in React: it changes a
   * custom property on three elements and must never cause a render. It
   * reads the transform the projector already wrote, so it asks the browser
   * for no layout.
   */
  useEffect(() => {
    let frame = 0;
    const tick = (): void => {
      frame = requestAnimationFrame(tick);
      const width = window.innerWidth;
      const height = window.innerHeight;
      const span = Math.min(width, height);
      const aimX = width / 2;
      const aimY = height / 2;

      for (const element of plates.current.values()) {
        const match = TRANSLATE.exec(element.style.transform);
        if (!match) continue;
        const x = Number(match[1]);
        const y = Number(match[2]);
        const distance = Math.hypot(x - aimX, y - aimY) / span;
        const near = 1 - Math.min(1, Math.max(0, (distance - NEAR) / (FAR - NEAR)));
        const inThumb = y > height - THUMB_H && (x < THUMB_W || x > width - THUMB_W) ? '1' : '0';
        /*
         * His plate is no use once he is off the screen: it would hang at
         * the edge pointing out of the room. Hidden rather than clamped in,
         * because a plate that is not over a raccoon is a label for nothing.
         */
        const off = x < -SHIFT_MAX || x > width + SHIFT_MAX || y < 0 || y > height ? '1' : '0';

        /*
         * A raccoon at the edge of the screen had half his name cut off by
         * it. The anchor stays exactly over him — moving that would make the
         * plate point at nothing — and the plate itself slides back inside
         * by as much as it has to, up to a limit, so it is still obviously
         * his. Reading offsetWidth here costs nothing: the projector only
         * writes transforms, which do not dirty layout.
         */
        const half = element.offsetWidth / 2;
        const edge = MARGIN + half;
        const shift = Math.max(-SHIFT_MAX, Math.min(SHIFT_MAX, clampTo(x, edge, width - edge) - x));
        element.style.setProperty('--shift', `${shift.toFixed(0)}px`);
        element.style.setProperty('--near', near.toFixed(2));
        element.style.setProperty('--thumb', inThumb);
        element.style.setProperty('--off', off);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  if (ids === '') return null;
  const cast = ids.split(',') as CharacterId[];

  return (
    <div className={styles.plateLayer} data-testid="nameplates">
      {cast.map((id) => {
        const character = CHARACTERS.find((c) => c.id === id);
        const roommate = roommates.find((r) => r.id === id);
        if (!character) return null;
        return (
          <div
            key={id}
            className={cx(
              styles.worldAnchor,
              styles.plateAnchor,
              talking.split(',').includes(id) && styles.plateQuiet,
            )}
            ref={anchor(id)}
            // Starts closed, so nothing flashes open on the first frame
            // before the loop has measured where it landed.
            style={vars({
              '--near': '0',
              '--thumb': '0',
              '--shift': '0px',
              '--off': '0',
              '--accent': character.accentColour,
            })}
          >
            <div className={styles.plate} data-testid={`plate-${id}`}>
              <span className={styles.plateName}>
                <span className={styles.plateDot} aria-hidden="true" />
                {character.name}
              </span>
              {roommate === undefined ? null : (
                <span className={styles.plateDoing}>{roommate.doing}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
