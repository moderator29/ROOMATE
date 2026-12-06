/**
 * Where did everybody go?
 *
 * On a phone the camera is tight, and a few seconds after spawn both
 * roommates have walked out of shot. The opening quest says "say hello to
 * everyone who lives here" and the screen gives you nothing to walk
 * towards. So: a small arrow at the edge of the screen for each roommate
 * you have not met yet, pointing the way.
 *
 * It only appears while that quest is open, and a roommate drops out of it
 * for good the first time he says something to you: a greeting is the quest
 * being answered, and an arrow to somebody you have already met is noise.
 *
 * The arrows read the same anchors the nameplates use, so they cost no
 * extra projection work and never disagree with the plates about where a
 * raccoon is.
 */

import { useEffect, useRef } from 'react';
import { CHARACTERS, type CharacterId } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { vars } from '../ui/index.ts';
import styles from './hud.module.css';

/** The quest the arrows belong to. Outside it they would be clutter. */
const MEET_QUEST = 'meet-the-roommates';

/** How far inside the frame an arrow sits, and the room the thumbs own. */
const INSET = 26;
const TOP_SAFE = 120;
const THUMB_H = 200;

/**
 * On a phone the quest card fills the bottom left and the action cluster the
 * bottom right, so an arrow is kept to the upper part of the frame rather
 * than parked on top of either.
 */
const NARROW = 480;
const NARROW_FLOOR = 0.56;

const TRANSLATE = /translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px/;

export function OffscreenMarkers(): React.JSX.Element | null {
  const quest = useGameStore((s) => s.quest?.id ?? null);
  const ids = useGameStore((s) => s.agents.map((a) => a.id).join(','));
  // Whoever is mid-sentence. A roommate speaks when he is greeted, which is
  // exactly the moment the arrow to him stops being useful.
  const talking = useGameStore((s) => s.bubbles.map((b) => b.actorId).join(','));
  const marks = useRef(new Map<CharacterId, HTMLDivElement>());
  /** Everyone who has spoken to you at least once this session. */
  const found = useRef(new Set<string>());

  for (const id of talking.split(',')) if (id !== '') found.current.add(id);

  useEffect(() => {
    let frame = 0;
    const tick = (): void => {
      frame = requestAnimationFrame(tick);
      const width = window.innerWidth;
      const height = window.innerHeight;

      for (const [id, element] of marks.current) {
        const anchor = document.querySelector<HTMLElement>(`[data-anchor="plate-${id}"]`);
        const match = anchor ? TRANSLATE.exec(anchor.style.transform) : null;
        if (!match) continue;
        const x = Number(match[1]);
        const y = Number(match[2]);
        const inShot =
          anchor?.style.visibility !== 'hidden' && x > 0 && x < width && y > 0 && y < height;
        if (inShot || found.current.has(id)) {
          element.style.setProperty('--mark', '0');
          continue;
        }
        const left = Math.min(Math.max(x, INSET), width - INSET);
        const floor =
          width < NARROW ? Math.min(height - THUMB_H, height * NARROW_FLOOR) : height - THUMB_H;
        const top = Math.min(Math.max(y, TOP_SAFE), floor);
        const angle = (Math.atan2(y - top, x - left) * 180) / Math.PI;
        element.style.setProperty('--mark', '1');
        element.style.setProperty('--mx', `${left.toFixed(0)}px`);
        element.style.setProperty('--my', `${top.toFixed(0)}px`);
        element.style.setProperty('--rot', `${angle.toFixed(0)}deg`);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  if (quest !== MEET_QUEST || ids === '') return null;

  return (
    <div className={styles.markLayer} aria-hidden="true" data-testid="offscreen-markers">
      {(ids.split(',') as CharacterId[]).map((id) => {
        const character = CHARACTERS.find((c) => c.id === id);
        if (!character) return null;
        return (
          <div
            key={id}
            className={styles.mark}
            data-testid={`mark-${id}`}
            ref={(element) => {
              if (element) marks.current.set(id, element);
              else marks.current.delete(id);
            }}
            style={vars({
              '--mark': '0',
              '--mx': '50%',
              '--my': '50%',
              '--rot': '0deg',
              '--accent': character.accentColour,
            })}
          >
            <span className={styles.markArrow} />
          </div>
        );
      })}
    </div>
  );
}
