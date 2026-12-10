/**
 * Who is in the flat, top left on the board.
 *
 * The panel is the shared one in `apps/client/src/ui`: a full list with room,
 * an avatar stack without. On a phone the stack opens the same list as a
 * sheet, which is what VISION section 7 asks for.
 */

import { FLAT_3B, formatNumber, t, type CopyId } from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';
import { useState } from 'react';
import { Avatar, PlayerListPanel, ReactionMark, Sheet, type PlayerEntry } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import styles from './hud.module.css';

/** What each mark says out loud, for a screen reader. Named, not composed. */
const MARK_COPY: Readonly<Record<EmoteMark, CopyId>> = {
  heart: 'hud.roommates.mark.heart',
  alert: 'hud.roommates.mark.alert',
  zzz: 'hud.roommates.mark.zzz',
  question: 'hud.roommates.mark.question',
};

/** How many Flat 3B sleeps. The flat owns the figure, not this panel. */
const CAPACITY = FLAT_3B.sleeps;

export function RoommatePanel(): React.JSX.Element {
  const roommates = useGameStore((s) => s.roommates);
  const [open, setOpen] = useState(false);

  const players: readonly PlayerEntry[] = roommates.map((mate) => ({
    id: mate.id,
    name: mate.name,
    characterId: mate.id,
    level: mate.level,
    online: mate.online,
    host: mate.host,
  }));

  return (
    <>
      <PlayerListPanel
        players={players}
        capacity={CAPACITY}
        compact
        onOpen={() => {
          setOpen(true);
        }}
        testId="roommate-stack"
      />

      <Sheet
        open={open}
        title={t('hud.roommates.title', {
          here: formatNumber(players.length),
          capacity: formatNumber(CAPACITY),
        })}
        onClose={() => {
          setOpen(false);
        }}
        testId="roommate-sheet"
      >
        {roommates.length === 0 ? (
          <p className={styles.doingNone} data-testid="roommate-doing-empty">
            {t('hud.roommates.alone')}
          </p>
        ) : null}

        {/*
          * The cast, in a row, one mark each.
          *
          * Lesson 11 of the founder's experience references, and the reason
          * the sheet is one list rather than two: it used to draw the shared
          * roster panel and then the same three names again underneath, so a
          * phone held sideways showed the heading twice and the line-up not
          * at all. One row per roommate — face, name, what they are up to,
          * and how you stand — fits the short screen `CLAUDE.md` §3 asks us
          * to design for.
          *
          * The mark is `castMark`'s, read off what they really remember
          * about the player. It is drawn in our own art, never a glyph from
          * a font: §6.
          */}
        <ul className={styles.castList} data-testid="roommate-doing">
          {roommates.map((mate) => (
            <li key={mate.id}>
              <Avatar characterId={mate.id} size={38} />
              <span className={styles.castWho}>
                <strong>{mate.name}</strong>
                <span className={styles.castDoing}>{mate.doing}</span>
              </span>
              <ReactionMark
                mark={mate.mark}
                size="s"
                plain
                label={t(MARK_COPY[mate.mark], { name: mate.name })}
                testId={`roommate-mark-${mate.id}`}
              />
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
