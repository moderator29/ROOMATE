/**
 * What a raccoon just said, thought, shouted or murmured.
 *
 * The container is not decoration. The speech-container sheet came back with
 * fifteen shapes and the review passed every one; four of them are built
 * here, and each is chosen by something that is really true of the line:
 *
 * - `say` — the rounded bubble with a tail. Out loud, to the room.
 * - `think` — the cloud, with two dots trailing down to the head it belongs
 *   to instead of a tail. A motive is not announced to anybody.
 * - `shout` — the spiky container. A row, a wind-up, a refusal.
 * - `whisper` — the dashed container, for a line said while the flat sleeps.
 *
 * The cloud and the spikes are drawn, not typed: a clip path and a row of
 * bumps, in the game's own cream and ink. Nothing here is a font character
 * standing in for a shape.
 */

import { cx } from './cx.ts';
import { vars } from './style.ts';
import type { SpeechTone } from '@roomate/content';
import styles from './SpeechBubble.module.css';

export interface SpeechBubbleProps {
  readonly text: string;
  /** Shown on its own line above the text. */
  readonly speaker?: string;
  /** The speaker's own colour, as the small mark before the name. */
  readonly colour?: string;
  /**
   * Which side the tail sits on. `centre` is for a bubble hanging over the
   * head of whoever is speaking: the point sits under the middle of the
   * bubble and aims straight down at him. `none` is for a line whose
   * speaker is out of shot.
   */
  readonly tail?: 'left' | 'right' | 'centre' | 'none';
  /** Said, thought, shouted or murmured. Said is the default. */
  readonly tone?: SpeechTone;
  /**
   * A voice note rather than words: a small waveform beside the text, which
   * moves while the clip is coming out of the speaker and rests when it is
   * not. The text is then the note's own short label.
   */
  readonly voice?: { readonly playing: boolean };
  readonly testId?: string;
}

/** What a raccoon just said, floating over its head. */
export function SpeechBubble({
  text,
  speaker,
  colour,
  tail = 'left',
  tone = 'say',
  voice,
  testId,
}: SpeechBubbleProps): React.JSX.Element {
  return (
    <div
      className={cx(
        styles.bubble,
        styles[tail],
        styles[tone],
        voice !== undefined && styles.voiceShape,
      )}
      role="note"
      data-tone={tone}
      data-voice={voice === undefined ? undefined : voice.playing ? 'playing' : 'resting'}
      data-testid={testId}
    >
      {/*
        The drawn shape, behind the words and outside them: a clip path cuts
        a box's children as well as its background, so the cloud and the
        spikes are their own layer and the text sits over it, clear of every
        lump. The inner copy is the cream fill; the outer one shows through
        as the ink line round it.
      */}
      {tone === 'think' || tone === 'shout' ? (
        <span className={styles.shape} aria-hidden="true">
          <span className={styles.fill} />
        </span>
      ) : null}
      {/* The two dots that tie a thought to the head under it. A thought
          has no tail: it was never said to anybody. */}
      {tone === 'think' ? (
        <span className={styles.dots} aria-hidden="true">
          <i />
          <i />
        </span>
      ) : null}
      <span className={styles.words}>
        {speaker === undefined ? null : (
          <span
            className={styles.speaker}
            style={colour === undefined ? undefined : vars({ '--accent': colour })}
          >
            {speaker}
          </span>
        )}
        {voice === undefined ? (
          text
        ) : (
          <span className={styles.voice}>
            <span className={cx(styles.wave, voice.playing && styles.waving)} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            {text}
          </span>
        )}
      </span>
    </div>
  );
}
