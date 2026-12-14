/**
 * The emote button: raises a mark over your raccoon's head.
 *
 * Four marks, the same four the protocol carries, so this is already the
 * shape the server will broadcast.
 */

import { useState } from 'react';
import { CircleAlert, Heart, MessageCircle, Moon, Smile } from '../ui/icons/index.ts';
import type { EmoteMark } from '@roomate/shared';
import { EMOTE_COPY, t } from '@roomate/content';
import { feedback, vars } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';

export const EMOTE_ICON = {
  alert: CircleAlert,
  question: MessageCircle,
  heart: Heart,
  zzz: Moon,
} as const satisfies Record<EmoteMark, unknown>;

const MARKS: readonly EmoteMark[] = ['alert', 'question', 'heart', 'zzz'];

export interface EmoteButtonProps {
  readonly game: GameApi;
}

export function EmoteButton({ game }: EmoteButtonProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const current = useGameStore((s) => s.emote);

  return (
    <div className={styles.emoteWrap}>
      {open
        ? MARKS.map((mark, index) => {
            const Icon = EMOTE_ICON[mark];
            return (
              <button
                key={mark}
                type="button"
                className={styles.iconButton}
                style={vars({ '--i': String(index) })}
                aria-label={t(EMOTE_COPY[mark])}
                onClick={() => {
                  feedback('select');
                  game.emote(mark);
                  setOpen(false);
                }}
              >
                <Icon size={20} aria-hidden />
              </button>
            );
          })
        : null}
      <button
        type="button"
        className={styles.iconButton}
        aria-label={open ? t('hud.emote.close') : t('hud.emote')}
        aria-expanded={open}
        data-testid="emote-button"
        onClick={() => {
          feedback(open ? 'close' : 'open');
          setOpen(!open);
        }}
      >
        <Smile size={22} aria-hidden color={current ? 'var(--c-gold)' : undefined} />
      </button>
    </div>
  );
}
