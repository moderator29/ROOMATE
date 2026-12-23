/**
 * The emote button: raises a mark over your raccoon's head.
 *
 * Four marks, the same four the protocol carries, so this is already the
 * shape the server will broadcast.
 */

import { CircleAlert, Heart, MessageCircle, Moon, Smile } from '../ui/icons/index.ts';
import type { EmoteMark } from '@roomate/shared';
import { EMOTE_COPY, t } from '@roomate/content';
import { feedback, usePresence, vars } from '../ui/index.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';

export const EMOTE_ICON = {
  alert: CircleAlert,
  question: MessageCircle,
  heart: Heart,
  zzz: Moon,
} as const satisfies Record<EmoteMark, unknown>;

const MARKS: readonly EmoteMark[] = ['alert', 'question', 'heart', 'zzz'];

/** Must match `--motion-exit`, which the marks' way out runs on. */
const EXIT_MS = 180;

export interface EmoteButtonProps {
  readonly game: GameApi;
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
  /** Folded into the actions wheel: its key is drawn only while the marks are out. */
  readonly folded: boolean;
}

export function EmoteButton({
  game,
  open,
  onOpen,
  folded,
}: EmoteButtonProps): React.JSX.Element | null {
  const { mounted } = usePresence(open, EXIT_MS);
  if (folded && !open && !mounted) return null;

  return (
    <div className={styles.emoteWrap} data-due="all">
      {open || mounted
        ? MARKS.map((mark, index) => {
            const Icon = EMOTE_ICON[mark];
            return (
              <button
                key={mark}
                type="button"
                className={styles.iconButton}
                data-leaving={open ? undefined : ''}
                inert={!open}
                style={vars({ '--i': String(index) })}
                aria-label={t(EMOTE_COPY[mark])}
                onClick={() => {
                  feedback('select');
                  game.emote(mark);
                  onOpen(false);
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
          onOpen(!open);
        }}
      >
        <Smile size={18} aria-hidden />
        <span className={styles.keyWord} aria-hidden>
          {t('hud.emote.key')}
        </span>
      </button>
    </div>
  );
}
