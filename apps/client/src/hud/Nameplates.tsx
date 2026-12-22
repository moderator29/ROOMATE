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
import { applyAnchorFit, fitAnchor } from '../overlay/anchorFit.ts';
import { playArea, underBar } from '../overlay/holdInside.ts';
import { useGameStore } from '../game/store.ts';
import { cx } from '../ui/cx.ts';
import { Nameplate, vars } from '../ui/index.ts';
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

export function Nameplates(): React.JSX.Element {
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
        setAnchor(
          `plate-${id}`,
          element,
          () => {
            const agent = useGameStore.getState().agents.find((a) => a.id === id);
            return [agent?.x ?? 0, PLATE_HEIGHT, agent?.z ?? 0];
          },
          /* Faded out by the room stop, and then it reserves no room. */
          { fadesWithMarks: true },
        );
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
        const fit = fitAnchor(element, width, height);
        if (!fit) continue;
        const distance = Math.hypot(fit.x - aimX, fit.y - aimY) / span;
        const near = 1 - Math.min(1, Math.max(0, (distance - NEAR) / (FAR - NEAR)));
        const inThumb =
          fit.y > height - THUMB_H && (fit.x < THUMB_W || fit.x > width - THUMB_W) ? '1' : '0';

        // The projector writes the slide and the off flag in the frame it
        // places the element; this keeps them right if it has not.
        applyAnchorFit(element, fit.x, fit.y, width, height);
        /* The bars are glass: a plate behind one shows through it as a ghost. */
        const plate = { width: element.offsetWidth, height: element.offsetHeight };
        const under = underBar(fit.x + fit.shift, fit.y, plate, playArea().bands);
        element.style.setProperty('--under', under ? '1' : '0');
        element.style.setProperty('--near', near.toFixed(2));
        element.style.setProperty('--thumb', inThumb);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  const cast = ids === '' ? [] : (ids.split(',') as CharacterId[]);

  return (
    <div className={styles.plateLayer} data-testid="nameplates" data-world-rest="">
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
            data-anchor={`plate-${id}`}
            // Starts closed, so nothing flashes open on the first frame
            // before the loop has measured where it landed.
            style={vars({
              '--near': '0',
              '--thumb': '0',
              '--shift': '0px',
              '--off': '0',
              '--under': '0',
              '--accent': character.accentColour,
            })}
          >
            <Nameplate
              name={character.name}
              accent={character.accentColour}
              testId={`plate-${id}`}
              {...(roommate === undefined ? {} : { doing: roommate.doing })}
            />
          </div>
        );
      })}
    </div>
  );
}
