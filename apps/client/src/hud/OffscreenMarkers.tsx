/**
 * Where did everybody go?
 *
 * On a phone the camera is tight, and a few seconds after spawn both
 * roommates have walked out of shot. The opening quest says "say hello to
 * everyone who lives here" and the screen gives you nothing to walk
 * towards. So: one small tab at the edge of the screen, "Meet Bill-Payer",
 * pointing the way to one roommate you have not met yet, and only while
 * none of the unmet are in shot: with somebody in front of you there is
 * already somebody to walk to.
 *
 * It only appears while that quest is open, and a roommate drops out of it
 * for good the first time he says something to you: a greeting is the quest
 * being answered, and an arrow to somebody you have already met is noise.
 *
 * The arrows use the same projection the nameplates do, so they cost no
 * extra work and never disagree with the plates about where a raccoon is.
 * They read it from `overlay/placements`, which the projector writes: this
 * used to be a `document.querySelector` and a regular expression over the
 * plate's inline transform, once per roommate per frame, which was both
 * needless work against the 30 fps floor and quietly fragile — a change to
 * how the transform is written would have stopped the arrows with nothing
 * thrown and nothing logged.
 */

import { useEffect, useRef } from 'react';
import { CHARACTERS, MEET_QUEST_ID, OFFSCREEN_MARKS, t, type CharacterId } from '@roomate/content';
import { readPlacement } from '../overlay/placements.ts';
import { useGameStore } from '../game/store.ts';
import { vars } from '../ui/index.ts';
import styles from './hud.module.css';

export function OffscreenMarkers(): React.JSX.Element | null {
  const quest = useGameStore((s) => s.quest?.id ?? null);
  /* Close enough to greet, in shot or not: the main key already names them. */
  const beside = useGameStore((s) => s.greetable.length > 0);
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
      /** The unmet, out of shot: the first of them is the one pointed at. */
      let next: { element: HTMLDivElement; x: number; y: number } | null = null;
      let company = false;

      for (const [id, element] of marks.current) {
        element.style.setProperty('--mark', '0');
        // No fresh point this frame: his plate has gone, or the projector has
        // not published it. Either way there is nowhere to point.
        const at = readPlacement(`plate-${id}`);
        if (at === null || found.current.has(id)) continue;
        const { x, y } = at;
        if (!at.hidden && x > 0 && x < width && y > 0 && y < height) company = true;
        else next ??= { element, x, y };
      }
      if (next === null || company) return;

      const { element, x, y } = next;
      const side = x < width / 2 ? 'left' : 'right';
      const left = side === 'left' ? 0 : width;
      /* One place on each edge, whoever it is and wherever he goes: only the
         arrow turns. */
      const top = height * OFFSCREEN_MARKS.at;
      element.dataset.side = side;
      const angle = (Math.atan2(y - top, x - left) * 180) / Math.PI;
      element.style.setProperty('--mark', '1');
      element.style.setProperty('--mx', `${left.toFixed(0)}px`);
      element.style.setProperty('--my', `${top.toFixed(0)}px`);
      element.style.setProperty('--rot', `${angle.toFixed(0)}deg`);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  if (quest !== MEET_QUEST_ID || ids === '' || beside) return null;

  return (
    <div
      className={styles.markLayer}
      aria-hidden="true"
      data-testid="offscreen-markers"
      data-world-rest=""
    >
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
            {t('hud.meet', { name: character.name.replace(/^The\s+/, '') })}
          </div>
        );
      })}
    </div>
  );
}
