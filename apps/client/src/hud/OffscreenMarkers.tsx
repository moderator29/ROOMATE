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
 * for good once you have said hello: an arrow to somebody you have already
 * met is noise.
 *
 * The arrow points at the next turn of the way there (`wayTowards.ts`): it
 * pointed straight at him, and a roommate in his bedroom sent a new player
 * into the living room's wall.
 *
 * Who is in shot is the projection the nameplates use, so it costs no
 * extra work and never disagrees with the plates about where a raccoon is.
 * They read it from `overlay/placements`, which the projector writes: this
 * used to be a `document.querySelector` and a regular expression over the
 * plate's inline transform, once per roommate per frame, which was both
 * needless work against the 30 fps floor and quietly fragile — a change to
 * how the transform is written would have stopped the arrows with nothing
 * thrown and nothing logged.
 */

import { useEffect, useRef } from 'react';
import { CHARACTERS, MEET_QUEST_ID, OFFSCREEN_MARKS, t, type CharacterId } from '@roomate/content';
import { safeSides } from '../overlay/safeArea.ts';
import { readPlacement } from '../overlay/placements.ts';
import { cameraView, playerBody } from '../scene/cameraView.ts';
import { useGameStore } from '../game/store.ts';
import { vars } from '../ui/index.ts';
import { bearingOnScreen, nextTurn } from './wayTowards.ts';
import styles from './hud.module.css';
import { screenSize } from '../overlay/measured.ts';

export function OffscreenMarkers(): React.JSX.Element | null {
  const quest = useGameStore((s) => s.quest?.id ?? null);
  /* Close enough to greet, in shot or not: the main key already names them. */
  const beside = useGameStore((s) => s.greetable.length > 0);
  /* Off the flat's own record of hellos, not one kept here: this unmounts
     with the screen, and a note of its own forgot everybody each time. */
  const ids = useGameStore((s) =>
    s.roommates
      /* The household lists the player too, who has no need of an arrow. */
      .filter((mate) => !mate.met && s.agents.some((agent) => agent.id === mate.id))
      .map((mate) => mate.id)
      .join(','),
  );
  const marks = useRef(new Map<CharacterId, HTMLDivElement>());
  useEffect(() => {
    let frame = 0;
    let bearing = 0;
    let looked: { readonly id: CharacterId; readonly at: number } | null = null;
    const tick = (): void => {
      frame = requestAnimationFrame(tick);
      const { width, height } = screenSize();
      /** The unmet, out of shot: the first of them is the one pointed at. */
      let next: { id: CharacterId; element: HTMLDivElement } | null = null;
      let company = false;

      for (const [id, element] of marks.current) {
        element.style.setProperty('--mark', '0');
        // No fresh point this frame: his plate has gone, or the projector has
        // not published it. Either way there is nowhere to point.
        const at = readPlacement(`plate-${id}`);
        if (at === null) continue;
        const { x, y } = at;
        if (!at.hidden && x > 0 && x < width && y > 0 && y < height) company = true;
        else next ??= { id, element };
      }
      if (next === null || company) return;

      const { id, element } = next;
      const now = performance.now();
      if (looked?.id !== id || now - looked.at > OFFSCREEN_MARKS.lookAgainMs) {
        const mate = useGameStore.getState().agents.find((agent) => agent.id === id);
        if (mate === undefined) return;
        looked = { id, at: now };
        bearing = bearingOnScreen(playerBody, nextTurn(playerBody, mate), cameraView.yaw);
      }
      const side = Math.abs(bearing) > 90 ? 'left' : 'right';
      const safe = safeSides();
      const left = side === 'left' ? safe.left : width - safe.right;
      /* One place on each edge, whoever it is and wherever he goes: only the
         arrow turns. */
      const top = height * OFFSCREEN_MARKS.at;
      element.dataset.side = side;
      element.style.setProperty('--mark', '1');
      element.style.setProperty('--mx', `${left.toFixed(0)}px`);
      element.style.setProperty('--my', `${top.toFixed(0)}px`);
      element.style.setProperty('--rot', `${bearing.toFixed(0)}deg`);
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
